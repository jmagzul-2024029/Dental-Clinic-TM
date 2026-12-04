import { Router } from 'express';
import { query } from '../db/pool.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { hashPassword } from '../utils/password.js';
import { sendAdminConfirmationEmail } from '../utils/emailTokens.js';

export const usersRouter = Router();

function safeUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    clinicId: row.clinic_id,
    status: row.status,
    createdAt: row.created_at,
  };
}

// Super admin: listar usuarios (filtros por clinicId, role)
usersRouter.get('/', requireAuth, requireRole('super_admin'), async (req, res) => {
  const { clinicId, role } = req.query;
  const conds = [];
  const vals = [];
  if (clinicId) { vals.push(clinicId); conds.push(`clinic_id = $${vals.length}`); }
  if (role) { vals.push(role); conds.push(`role = $${vals.length}`); }
  const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
  const result = await query(
    `SELECT id, name, email, role, clinic_id, status, created_at FROM users ${where} ORDER BY created_at DESC`,
    vals,
  );
  res.json({ ok: true, users: result.rows.map(safeUser) });
});

// Admin de clínica: ver solo admins de su propia clínica (solo lectura)
usersRouter.get('/clinic-admins/me', requireAuth, requireRole('admin'), async (req, res) => {
  const result = await query(
    `SELECT id, name, email, role, clinic_id, status, created_at FROM users WHERE role='admin' AND clinic_id=$1 ORDER BY created_at DESC`,
    [req.auth.clinicId],
  );
  res.json({ ok: true, users: result.rows.map(safeUser) });
});

// Super admin: crear admin de clínica
usersRouter.post('/clinic-admins', requireAuth, requireRole('super_admin'), async (req, res) => {
  const { name, email, password, clinicId } = req.body || {};
  if (!name || !email || !password || !clinicId) {
    return res.status(400).json({ ok: false, error: 'Nombre, correo, contraseña y clínica son obligatorios.' });
  }
  if (String(password).length < 6) return res.status(400).json({ ok: false, error: 'La contraseña debe tener al menos 6 caracteres.' });

  const normalized = String(email).trim().toLowerCase();
  const exists = await query('SELECT id FROM users WHERE email = $1', [normalized]);
  if (exists.rowCount > 0) return res.status(409).json({ ok: false, error: 'Ya existe un usuario con ese correo.' });

  const clinic = await query('SELECT id, name FROM clinics WHERE id = $1', [clinicId]);
  if (clinic.rowCount === 0) return res.status(404).json({ ok: false, error: 'Clínica no encontrada.' });

  const passwordHash = await hashPassword(String(password));
  const result = await query(
    `INSERT INTO users (name, email, password_hash, role, clinic_id, status)
     VALUES ($1,$2,$3,'admin',$4,'pending') RETURNING id, name, email, role, clinic_id, status, created_at`,
    [String(name).trim(), normalized, passwordHash, clinicId],
  );
  const user = result.rows[0];
  const confirmation = await sendAdminConfirmationEmail({ user, clinicName: clinic.rows[0].name });
  res.status(201).json({ ok: true, user: safeUser(user), confirmation });
});

usersRouter.post('/:id/resend-confirmation', requireAuth, requireRole('super_admin'), async (req, res) => {
  const result = await query('SELECT id, name, email, role, clinic_id, status FROM users WHERE id = $1', [req.params.id]);
  const user = result.rows[0];
  if (!user) return res.status(404).json({ ok: false, error: 'Usuario no encontrado.' });
  if (user.role !== 'admin') return res.status(400).json({ ok: false, error: 'Solo aplica para administradores de clínica.' });
  const clinic = await query('SELECT name FROM clinics WHERE id = $1', [user.clinic_id]);
  await query(`UPDATE users SET status='pending', updated_at=NOW() WHERE id=$1`, [user.id]);
  const confirmation = await sendAdminConfirmationEmail({ user, clinicName: clinic.rows[0]?.name });
  res.json({ ok: true, confirmation });
});

usersRouter.delete('/:id', requireAuth, requireRole('super_admin'), async (req, res) => {
  const target = await query('SELECT id, role FROM users WHERE id = $1', [req.params.id]);
  if (target.rowCount === 0) return res.status(404).json({ ok: false, error: 'Usuario no encontrado.' });
  if (target.rows[0].role === 'super_admin') return res.status(403).json({ ok: false, error: 'No se puede eliminar un super admin.' });
  await query('DELETE FROM users WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
});
