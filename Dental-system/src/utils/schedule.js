/**
 * Utilidades para horarios y agenda de clínicas.
 * Modelo de horario por día:
 * { active: boolean, start: 'HH:MM', end: 'HH:MM' }
 */

export const DAY_KEYS = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'];
export const DAY_LABELS = {
  lun: 'Lunes',
  mar: 'Martes',
  mie: 'Miércoles',
  jue: 'Jueves',
  vie: 'Viernes',
  sab: 'Sábado',
  dom: 'Domingo',
};

export const DEFAULT_SCHEDULE = {
  lun: { active: true, start: '08:00', end: '18:00' },
  mar: { active: true, start: '08:00', end: '18:00' },
  mie: { active: true, start: '08:00', end: '18:00' },
  jue: { active: true, start: '08:00', end: '18:00' },
  vie: { active: true, start: '08:00', end: '18:00' },
  sab: { active: true, start: '08:00', end: '13:00' },
  dom: { active: false, start: '08:00', end: '13:00' },
};

export const SLOT_MINUTES = 30;

export function getDayKey(dateStr) {
  // dateStr: YYYY-MM-DD
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const idx = date.getDay(); // 0=Dom,1=Lun,...
  return ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab'][idx];
}

export function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function fromMinutes(total) {
  const h = String(Math.floor(total / 60)).padStart(2, '0');
  const m = String(total % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function isPastDate(dateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = dateStr.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  return target < today;
}

export function getDaySchedule(clinic, dateStr) {
  const schedule = clinic?.schedule || DEFAULT_SCHEDULE;
  const key = getDayKey(dateStr);
  return { key, config: schedule[key] };
}

export function generateSlots(clinic, dateStr, slotMinutes = SLOT_MINUTES) {
  const { config } = getDaySchedule(clinic, dateStr);
  if (!config?.active) return [];
  const start = toMinutes(config.start);
  const end = toMinutes(config.end);
  if (end <= start) return [];
  const slots = [];
  for (let t = start; t + slotMinutes <= end; t += slotMinutes) {
    slots.push(fromMinutes(t));
  }
  return slots;
}

export function isTimeWithinSchedule(clinic, dateStr, time) {
  const slots = generateSlots(clinic, dateStr);
  return slots.includes(time);
}

export function isSlotTaken(appointments, clinicId, dateStr, time, ignoreId = null) {
  return appointments.some(
    (a) =>
      a.id !== ignoreId &&
      a.clinicId === clinicId &&
      a.date === dateStr &&
      a.time === time &&
      a.status !== 'cancelada',
  );
}

export function formatSchedule(schedule = DEFAULT_SCHEDULE) {
  return DAY_KEYS.map((k) => {
    const day = schedule[k];
    const label = DAY_LABELS[k];
    if (!day?.active) return `${label}: Cerrado`;
    return `${label}: ${day.start} - ${day.end}`;
  }).join(' | ');
}

export function scheduleSummary(schedule = DEFAULT_SCHEDULE) {
  // Resumen corto para tarjetas
  const active = DAY_KEYS.filter((k) => schedule[k]?.active);
  if (active.length === 0) return 'Cerrado';
  const first = active[0];
  const last = active[active.length - 1];
  const sameHours = active.every(
    (k) => schedule[k].start === schedule[first].start && schedule[k].end === schedule[first].end,
  );
  if (sameHours && active.length > 1) {
    return `${DAY_LABELS[first]} a ${DAY_LABELS[last]}: ${schedule[first].start} - ${schedule[first].end}`;
  }
  return active.map((k) => `${DAY_LABELS[k].slice(0, 3)} ${schedule[k].start}-${schedule[k].end}`).join(', ');
}
