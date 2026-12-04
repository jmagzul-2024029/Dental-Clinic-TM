import { Router } from 'express';
import { query } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { generateSlots, todayInTZ, getDayKey } from '../utils/schedule.js';

export const appointmentsRouter = Router();

function mapApt(r) {
  return {
    id: r.id,
    clinicId: r.clinic_id,
    patientId: r.patient_id,
    patientName: r.patient_name,
    patientEmail: r.patient_email,
    serviceId: r.service_id,
    service: r.service_name,
    date: r.date instanceof Date ? r.date.toISOString().slice(0, 10) : String(r.date).slice(0, 10),
    time: String(r.time).slice(0, 5),
    status: r.status,
    notes: r.notes,
    createdAt: r.created_at,
  };
}

appointmentsRouter.get('/', requireAuth, async (req, res) => {
  const { clinicId, date } = req.query;
  const conds = [];
  const vals = [];

  if (req.auth.role === 'super_admin') {
    if (clinicId) { vals.push(clinicId); conds.push(`a.clinic_id = $${vals.length}`); }
  } else if (req.auth.role === 'admin') {
    vals.push(req.auth.clinicId);
    conds.push(`a.clinic_id = $${vals.length}`);
  } else {
    vals.push(req.auth.id);
    conds.push(`a.patient_id = $${vals.length}`);
  }
  if (date) { vals.push(date); conds.push(`a.date = $${vals.length}`); }

  const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
  const result = await query(
    `SELECT a.*, u.name AS patient_name, u.email AS patient_email
     FROM appointments a
     JOIN users u ON u.id = a.patient_id
     ${where}
     ORDER BY a.date DESC, a.time DESC`,
    vals,
  );
  res.json({ ok: true, appointments: result.rows.map(mapApt) });
});

appointmentsRouter.post('/', requireAuth, async (req, res) => {
  const { clinicId, serviceId, service, date, time, notes } = req.body || {};
  if (!clinicId || !date || !time || (!serviceId && !service)) {
    return res.status(400).json({ ok: false, error: 'Clínica, servicio, fecha y hora son obligatorios.' });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
    return res.status(400).json({ ok: false, error: 'Formato de fecha inválido.' });
  }
  if (!/^\d{2}:\d{2}/.test(String(time))) {
    return res.status(400).json({ ok: false, error: 'Formato de hora inválido.' });
  }

  // Solo usuarios/pacientes (y también admins/super podrían, pero mantengamos simple: reservar como el usuario autenticado)
  const patientId = req.auth.id;

  // Validar fecha no pasada en UTC-6
  const today = todayInTZ('America/Guatemala');
  if (String(date) < today) return res.status(400).json({ ok: false, error: 'No puedes agendar en una fecha anterior a hoy.' });

  const clinicRes = await query('SELECT * FROM clinics WHERE id = $1 AND active = TRUE', [clinicId]);
  if (clinicRes.rowCount === 0) return res.status(404).json({ ok: false, error: 'Clínica no encontrada o inactiva.' });
  const clinic = clinicRes.rows[0];

  const dayKey = getDayKey(String(date));
  const dayConfig = clinic.schedule?.[dayKey];
  if (!dayConfig?.active) return res.status(400).json({ ok: false, error: 'La clínica no atiende en la fecha seleccionada.' });

  const slots = generateSlots(clinic.schedule, String(date), clinic.slot_minutes || 30);
  const hhmm = String(time).slice(0, 5);
  if (!slots.includes(hhmm)) return res.status(400).json({ ok: false, error: 'El horario seleccionado está fuera del horario de atención.' });

  let serviceName = service;
  let resolvedServiceId = serviceId || null;
  if (serviceId) {
    const sRes = await query('SELECT id, name, active FROM services WHERE id = $1 AND clinic_id = $2', [serviceId, clinicId]);
    if (sRes.rowCount === 0) return res.status(400).json({ ok: false, error: 'Servicio inválido.' });
    if (!sRes.rows[0].active) return res.status(400).json({ ok: false, error: 'Servicio no disponible.' });
    serviceName = sRes.rows[0].name;
    resolvedServiceId = sRes.rows[0].id;
  }

  try {
    const result = await query(
      `INSERT INTO appointments (clinic_id, patient_id, service_id, service_name, date, time, status, notes)
       VALUES ($1,$2,$3,$4,$5,$6,'pendiente',$7)
       RETURNING *`,
      [clinicId, patientId, resolvedServiceId, String(serviceName), date, hhmm, notes || null],
    );
    // join patient info
    const row = result.rows[0];
    const u = await query('SELECT name, email FROM users WHERE id = $1', [patientId]);
    res.status(201).json({ ok: true, appointment: mapApt({ ...row, patient_name: u.rows[0].name, patient_email: u.rows[0].email }) });
  } catch (err) {
    // unique violation for active slot
    if (err.code === '23505') {
      return res.status(409).json({ ok: false, error: 'Ese horario ya fue ocupado. Selecciona otro horario disponible.' });
    }
    throw err;
  }
});

appointmentsRouter.patch('/:id/status', requireAuth, async (req, res) => {
  const { status } = req.body || {};
  const allowed = ['pendiente', 'confirmada', 'completada', 'cancelada'];
  if (!allowed.includes(status)) return res.status(400).json({ ok: false, error: 'Estado inválido.' });

  const aptRes = await query(
    `SELECT a.*, u.name AS patient_name, u.email AS patient_email FROM appointments a JOIN users u ON u.id=a.patient_id WHERE a.id=$1`,
    [req.params.id],
  );
  if (aptRes.rowCount === 0) return res.status(404).json({ ok: false, error: 'Cita no encontrada.' });
  const apt = aptRes.rows[0];

  const isOwner = req.auth.id === apt.patient_id;
  const isClinicAdmin = req.auth.role === 'admin' && req.auth.clinicId === apt.clinic_id;
  const isSuper = req.auth.role === 'super_admin';

  if (!(isSuper || isClinicAdmin || (isOwner && status === 'cancelada'))) {
    return res.status(403).json({ ok: false, error: 'No tienes permiso para cambiar este estado.' });
  }

  const result = await query(
    `UPDATE appointments SET status=$1, updated_at=NOW() WHERE id=$2 RETURNING *`,
    [status, req.params.id],
  );
  const row = result.rows[0];
  res.json({ ok: true, appointment: mapApt({ ...row, patient_name: apt.patient_name, patient_email: apt.patient_email }) });
});
