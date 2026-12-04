import { Router } from 'express';
import { query } from '../db/pool.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const staffRouter = Router();

function canManageClinic(req, clinicId) {
  if (req.auth.role === 'super_admin') return true;
  if (req.auth.role === 'admin' && req.auth.clinicId === clinicId) return true;
  return false;
}

staffRouter.get('/', async (req, res) => {
  const { clinicId } = req.query;
  if (!clinicId) return res.status(400).json({ ok: false, error: 'clinicId es requerido.' });
  const result = await query(
    `SELECT id, clinic_id, name, role, specialty, bio, photo_url, active, created_at
     FROM staff WHERE clinic_id = $1 AND active = TRUE ORDER BY created_at ASC`,
    [clinicId],
  );
  res.json({ ok: true, staff: result.rows.map((r) => ({
    id: r.id, clinicId: r.clinic_id, name: r.name, role: r.role, specialty: r.specialty, bio: r.bio, photoUrl: r.photo_url, active: r.active,
  })) });
});

staffRouter.post('/', requireAuth, requireRole('super_admin', 'admin'), async (req, res) => {
  const { clinicId, name, role, specialty, bio, photoUrl } = req.body || {};
  if (!clinicId || !name || !role) return res.status(400).json({ ok: false, error: 'clinicId, nombre y rol son obligatorios.' });
  if (!canManageClinic(req, clinicId)) return res.status(403).json({ ok: false, error: 'No puedes gestionar el equipo de otra clínica.' });
  const result = await query(
    `INSERT INTO staff (clinic_id, name, role, specialty, bio, photo_url)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [clinicId, name.trim(), role.trim(), specialty || null, bio || null, photoUrl || null],
  );
  const r = result.rows[0];
  res.status(201).json({ ok: true, staff: { id: r.id, clinicId: r.clinic_id, name: r.name, role: r.role, specialty: r.specialty, bio: r.bio, photoUrl: r.photo_url, active: r.active } });
});

staffRouter.put('/:id', requireAuth, requireRole('super_admin', 'admin'), async (req, res) => {
  const existing = await query('SELECT * FROM staff WHERE id = $1', [req.params.id]);
  if (existing.rowCount === 0) return res.status(404).json({ ok: false, error: 'Miembro no encontrado.' });
  const row = existing.rows[0];
  if (!canManageClinic(req, row.clinic_id)) return res.status(403).json({ ok: false, error: 'No puedes gestionar el equipo de otra clínica.' });
  const { name, role, specialty, bio, photoUrl, active } = req.body || {};
  const result = await query(
    `UPDATE staff SET name=$1, role=$2, specialty=$3, bio=$4, photo_url=$5, active=$6, updated_at=NOW() WHERE id=$7 RETURNING *`,
    [name ?? row.name, role ?? row.role, specialty ?? row.specialty, bio ?? row.bio, photoUrl ?? row.photo_url, typeof active === 'boolean' ? active : row.active, req.params.id],
  );
  const r = result.rows[0];
  res.json({ ok: true, staff: { id: r.id, clinicId: r.clinic_id, name: r.name, role: r.role, specialty: r.specialty, bio: r.bio, photoUrl: r.photo_url, active: r.active } });
});

staffRouter.delete('/:id', requireAuth, requireRole('super_admin', 'admin'), async (req, res) => {
  const existing = await query('SELECT clinic_id FROM staff WHERE id = $1', [req.params.id]);
  if (existing.rowCount === 0) return res.status(404).json({ ok: false, error: 'Miembro no encontrado.' });
  if (!canManageClinic(req, existing.rows[0].clinic_id)) return res.status(403).json({ ok: false, error: 'No puedes gestionar el equipo de otra clínica.' });
  await query('DELETE FROM staff WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
});
