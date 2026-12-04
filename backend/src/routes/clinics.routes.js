import { Router } from 'express';
import { query } from '../db/pool.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { hashPassword } from '../utils/password.js';
import { sendAdminConfirmationEmail } from '../utils/emailTokens.js';

export const clinicsRouter = Router();

function mapClinic(row) {
  return {
    id: row.id,
    name: row.name,
    address: row.address,
    phone: row.phone,
    email: row.email,
    description: row.description,
    logoUrl: row.logo_url,
    schedule: row.schedule || {},
    slotMinutes: row.slot_minutes,
    active: row.active,
    services: row.services || [],
  };
}

async function getClinicWithServices(clinicId) {
  const c = await query('SELECT * FROM clinics WHERE id = $1', [clinicId]);
  if (c.rowCount === 0) return null;
  const s = await query('SELECT id, name, duration_minutes, price, active FROM services WHERE clinic_id = $1 ORDER BY name', [clinicId]);
  return { ...mapClinic(c.rows[0]), services: s.rows.map((r) => ({ id: r.id, name: r.name, durationMinutes: r.duration_minutes, price: r.price, active: r.active })) };
}

// Público: listar clínicas activas
clinicsRouter.get('/', async (_req, res) => {
  const clinics = await query('SELECT * FROM clinics WHERE active = TRUE ORDER BY created_at DESC');
  const ids = clinics.rows.map((c) => c.id);
  let servicesByClinic = {};
  if (ids.length > 0) {
    const svc = await query('SELECT id, clinic_id, name, duration_minutes, price, active FROM services WHERE clinic_id = ANY($1::uuid[]) ORDER BY name', [ids]);
    for (const s of svc.rows) {
      servicesByClinic[s.clinic_id] = servicesByClinic[s.clinic_id] || [];
      servicesByClinic[s.clinic_id].push({ id: s.id, name: s.name, durationMinutes: s.duration_minutes, price: s.price, active: s.active });
    }
  }
  res.json({ ok: true, clinics: clinics.rows.map((c) => ({ ...mapClinic(c), services: servicesByClinic[c.id] || [] })) });
});

clinicsRouter.get('/me', requireAuth, requireRole('admin'), async (req, res) => {
  const clinic = await getClinicWithServices(req.auth.clinicId);
  if (!clinic) return res.status(404).json({ ok: false, error: 'Clínica no encontrada.' });
  res.json({ ok: true, clinic });
});

clinicsRouter.get('/:id', async (req, res) => {
  const clinic = await getClinicWithServices(req.params.id);
  if (!clinic) return res.status(404).json({ ok: false, error: 'Clínica no encontrada.' });
  res.json({ ok: true, clinic });
});

// Super admin: crear clínica + admin dueño
clinicsRouter.post('/', requireAuth, requireRole('super_admin'), async (req, res) => {
  const { clinic, ownerAdmin } = req.body || {};
  if (!clinic?.name || !clinic?.address) return res.status(400).json({ ok: false, error: 'Nombre y dirección son obligatorios.' });
  if (!ownerAdmin?.name || !ownerAdmin?.email || !ownerAdmin?.password) {
    return res.status(400).json({ ok: false, error: 'Datos del administrador dueño son obligatorios.' });
  }
  if (String(ownerAdmin.password).length < 6) return res.status(400).json({ ok: false, error: 'La contraseña debe tener al menos 6 caracteres.' });

  const email = String(ownerAdmin.email).trim().toLowerCase();
  const exists = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (exists.rowCount > 0) return res.status(409).json({ ok: false, error: 'Ya existe un usuario con ese correo.' });

  const schedule = clinic.schedule || {};
  const slotMinutes = Number(clinic.slotMinutes) || 30;
  const services = Array.isArray(clinic.services) ? clinic.services : [];

  const client = await (await import('../db/pool.js')).pool.connect();
  try {
    await client.query('BEGIN');
    const cRes = await client.query(
      `INSERT INTO clinics (name, address, phone, email, description, logo_url, schedule, slot_minutes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [clinic.name.trim(), clinic.address.trim(), clinic.phone || null, clinic.email || null, clinic.description || null, clinic.logoUrl || null, schedule, slotMinutes],
    );
    const createdClinic = cRes.rows[0];

    for (const s of services) {
      const name = typeof s === 'string' ? s : s?.name;
      if (!name) continue;
      await client.query(
        `INSERT INTO services (clinic_id, name, duration_minutes, price) VALUES ($1,$2,$3,$4)`,
        [createdClinic.id, String(name).trim(), Number(s.durationMinutes) || slotMinutes, s.price ?? null],
      );
    }

    const passwordHash = await hashPassword(String(ownerAdmin.password));
    const uRes = await client.query(
      `INSERT INTO users (name, email, password_hash, role, clinic_id, status)
       VALUES ($1,$2,$3,'admin',$4,'pending') RETURNING id, name, email, role, clinic_id, status`,
      [String(ownerAdmin.name).trim(), email, passwordHash, createdClinic.id],
    );
    await client.query('COMMIT');

    const adminUser = uRes.rows[0];
    const confirmation = await sendAdminConfirmationEmail({ user: adminUser, clinicName: createdClinic.name });
    const fullClinic = await getClinicWithServices(createdClinic.id);
    res.status(201).json({ ok: true, clinic: fullClinic, confirmation });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

clinicsRouter.put('/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  // super_admin puede editar cualquier clínica; admin solo la suya
  if (req.auth.role === 'admin' && req.auth.clinicId !== id) {
    return res.status(403).json({ ok: false, error: 'No puedes modificar otra clínica.' });
  }
  if (!['super_admin', 'admin'].includes(req.auth.role)) {
    return res.status(403).json({ ok: false, error: 'No autorizado.' });
  }

  const { clinic } = req.body || {};
  if (!clinic) return res.status(400).json({ ok: false, error: 'Datos requeridos.' });

  const existing = await query('SELECT * FROM clinics WHERE id = $1', [id]);
  if (existing.rowCount === 0) return res.status(404).json({ ok: false, error: 'Clínica no encontrada.' });

  const prev = existing.rows[0];
  const next = {
    name: clinic.name?.trim() ?? prev.name,
    address: clinic.address?.trim() ?? prev.address,
    phone: clinic.phone ?? prev.phone,
    email: clinic.email ?? prev.email,
    description: clinic.description ?? prev.description,
    logoUrl: clinic.logoUrl ?? prev.logo_url,
    schedule: clinic.schedule ?? prev.schedule,
    slotMinutes: Number(clinic.slotMinutes) || prev.slot_minutes,
    active: typeof clinic.active === 'boolean' ? clinic.active : prev.active,
  };

  await query(
    `UPDATE clinics SET name=$1,address=$2,phone=$3,email=$4,description=$5,logo_url=$6,schedule=$7,slot_minutes=$8,active=$9,updated_at=NOW() WHERE id=$10`,
    [next.name, next.address, next.phone, next.email, next.description, next.logoUrl, next.schedule, next.slotMinutes, next.active, id],
  );

  // Si envían servicios, reemplazar (super_admin o admin de su propia clínica)
  if (Array.isArray(clinic.services)) {
    await query('DELETE FROM services WHERE clinic_id = $1', [id]);
    for (const s of clinic.services) {
      const name = typeof s === 'string' ? s : s?.name;
      if (!name) continue;
      await query(
        `INSERT INTO services (clinic_id, name, duration_minutes, price, active) VALUES ($1,$2,$3,$4,$5)`,
        [id, String(name).trim(), Number(s.durationMinutes) || next.slotMinutes, s.price ?? null, s.active !== false],
      );
    }
  }

  const updated = await getClinicWithServices(id);
  res.json({ ok: true, clinic: updated });
});

clinicsRouter.delete('/:id', requireAuth, requireRole('super_admin'), async (req, res) => {
  const { id } = req.params;
  // Eliminar admins de la clínica primero para evitar violar users_admin_clinic_check
  await query("DELETE FROM users WHERE clinic_id = $1 AND role = 'admin'", [id]);
  await query('UPDATE users SET clinic_id = NULL WHERE clinic_id = $1', [id]);
  await query('DELETE FROM clinics WHERE id = $1', [id]);
  res.json({ ok: true });
});
