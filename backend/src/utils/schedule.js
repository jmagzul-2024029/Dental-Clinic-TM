export const DAY_KEYS = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'];

export function getDayKey(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const idx = date.getUTCDay(); // 0=dom
  return ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab'][idx];
}

export function toMinutes(hhmm) {
  const [h, m] = String(hhmm).slice(0, 5).split(':').map(Number);
  return h * 60 + m;
}

export function fromMinutes(total) {
  const h = String(Math.floor(total / 60)).padStart(2, '0');
  const m = String(total % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function todayInTZ(timeZone = 'America/Guatemala') {
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
  return fmt.format(new Date()); // YYYY-MM-DD
}

export function generateSlots(schedule, dateStr, slotMinutes = 30) {
  const key = getDayKey(dateStr);
  const day = schedule?.[key];
  if (!day?.active) return [];
  const start = toMinutes(day.start);
  const end = toMinutes(day.end);
  if (end <= start) return [];
  const slots = [];
  for (let t = start; t + slotMinutes <= end; t += slotMinutes) slots.push(fromMinutes(t));
  return slots;
}
