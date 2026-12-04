import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { DAY_LABELS, generateSlots, getDayKey, isPastDate, isSlotTaken, scheduleSummary } from '../utils/schedule';

function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function BookAppointment() {
  const { clinicId } = useParams();
  const { currentUser } = useAuth();
  const { clinics, appointments, addAppointment } = useData();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    clinicId: clinicId || clinics[0]?.id || '',
    service: '',
    date: '',
    time: '',
    notes: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const selectedClinic = useMemo(() => clinics.find((c) => c.id === form.clinicId), [clinics, form.clinicId]);
  const minDate = todayStr();

  const dayInfo = useMemo(() => {
    if (!selectedClinic || !form.date) return null;
    const key = getDayKey(form.date);
    const config = selectedClinic.schedule?.[key];
    return { key, label: DAY_LABELS[key], config };
  }, [selectedClinic, form.date]);

  const slots = useMemo(() => {
    if (!selectedClinic || !form.date) return [];
    if (isPastDate(form.date)) return [];
    return generateSlots(selectedClinic, form.date, selectedClinic.slotMinutes || 30).map((time) => ({
      time,
      taken: isSlotTaken(appointments, selectedClinic.id, form.date, time),
    }));
  }, [selectedClinic, form.date, appointments]);

  const handleChange = (key) => (e) => {
    const value = e.target.value;
    setError('');
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'clinicId') {
        const clinic = clinics.find((c) => c.id === value);
        const names = (clinic?.services || []).map((s) => typeof s === 'string' ? s : s.name);
        if (clinic && !names.includes(prev.service)) next.service = '';
        next.time = '';
      }
      if (key === 'date') next.time = '';
      return next;
    });
  };

  const selectSlot = (time, taken) => {
    if (taken) return;
    setError('');
    setForm((prev) => ({ ...prev, time }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.clinicId || !form.service || !form.date || !form.time) {
      setError('Completa clínica, servicio, fecha y selecciona un horario disponible.');
      return;
    }
    if (isPastDate(form.date)) {
      setError('No puedes agendar en una fecha anterior a hoy.');
      return;
    }
    const clinic = clinics.find((c) => c.id === form.clinicId);
    if (!clinic) { setError('Clínica no válida.'); return; }
    const dayKey = getDayKey(form.date);
    const dayConfig = clinic.schedule?.[dayKey];
    if (!dayConfig?.active) {
      setError(`La clínica no atiende los días ${DAY_LABELS[dayKey].toLowerCase()}.`);
      return;
    }
    const validSlots = generateSlots(clinic, form.date, clinic.slotMinutes || 30);
    if (!validSlots.includes(form.time)) {
      setError('El horario seleccionado está fuera del horario de atención de la clínica.');
      return;
    }
    if (isSlotTaken(appointments, clinic.id, form.date, form.time)) {
      setError('Ese horario ya fue ocupado. Selecciona otro horario disponible.');
      return;
    }

    const res = await addAppointment({
      clinicId: form.clinicId,
      service: form.service,
      date: form.date,
      time: form.time,
      notes: form.notes.trim(),
    });
    if (!res.ok) { setError(res.error); return; }

    setSuccess('Cita agendada correctamente. Te redirigiremos a "Mis citas".');
    setForm((prev) => ({ ...prev, service: '', date: '', time: '', notes: '' }));
    setTimeout(() => navigate('/panel/mis-citas'), 1200);
  };

  return (
    <div className="page">
      <div className="container">
        <div className="page-header">
          <h1>Agendar cita</h1>
          <p>Elige clínica, servicio, fecha y un horario disponible. Solo se muestran horarios dentro del horario de atención.</p>
        </div>

        <div className="booking-layout">
          <div className="card">
            {error && <div className="alert alert-error">{error}</div>}
            {success && <div className="alert alert-success">{success}</div>}

            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="clinic">Clínica *</label>
                  <select id="clinic" className="form-control" value={form.clinicId} onChange={handleChange('clinicId')} required>
                    <option value="">Selecciona una clínica</option>
                    {clinics.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="service">Servicio *</label>
                  <select id="service" className="form-control" value={form.service} onChange={handleChange('service')} required disabled={!selectedClinic}>
                    <option value="">Selecciona un servicio</option>
                    {selectedClinic?.services.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="date">Fecha *</label>
                  <input id="date" type="date" className="form-control" value={form.date} min={minDate} onChange={handleChange('date')} required />
                  <div className="form-hint">No se permiten fechas anteriores a hoy.</div>
                </div>
                <div className="form-group">
                  <label>Horario seleccionado *</label>
                  <input className="form-control" value={form.time || ''} readOnly placeholder="Selecciona un horario en la agenda" required />
                </div>
              </div>

              <div className="form-group">
                <label>Agenda de horarios</label>
                {!selectedClinic && <div className="alert alert-info">Selecciona una clínica para ver horarios.</div>}
                {selectedClinic && !form.date && <div className="alert alert-info">Selecciona una fecha para ver los horarios disponibles.</div>}
                {selectedClinic && form.date && dayInfo && !dayInfo.config?.active && (
                  <div className="alert alert-error">La clínica no atiende los días {dayInfo.label.toLowerCase()}. Elige otra fecha.</div>
                )}
                {selectedClinic && form.date && dayInfo?.config?.active && (
                  <>
                    <p className="text-sm text-muted mb-2">
                      {dayInfo.label}: {dayInfo.config.start} - {dayInfo.config.end} · Intervalos de {selectedClinic.slotMinutes || 30} min
                    </p>
                    <div className="slots-grid">
                      {slots.map(({ time, taken }) => (
                        <button
                          key={time}
                          type="button"
                          className={`slot-btn ${taken ? 'slot-taken' : 'slot-free'} ${form.time === time ? 'slot-selected' : ''}`}
                          onClick={() => selectSlot(time, taken)}
                          disabled={taken}
                          title={taken ? 'Horario ocupado' : 'Horario disponible'}
                        >
                          {time}
                          <span className="slot-status">{taken ? 'Ocupado' : 'Disponible'}</span>
                        </button>
                      ))}
                    </div>
                    <div className="slots-legend mt-1">
                      <span><i className="legend-dot free"></i> Disponible</span>
                      <span><i className="legend-dot selected"></i> Seleccionado</span>
                      <span><i className="legend-dot taken"></i> Ocupado</span>
                    </div>
                  </>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="notes">Notas (opcional)</label>
                <textarea id="notes" className="form-control" value={form.notes} onChange={handleChange('notes')} placeholder="Motivo de la cita o indicaciones" />
              </div>

              <div className="alert alert-info text-sm">
                Agendando como <strong>{currentUser.name}</strong> ({currentUser.email})
              </div>

              <button type="submit" className="btn btn-primary">Confirmar cita</button>
            </form>
          </div>

          <aside className="card booking-side">
            <h2 style={{ fontSize: '1.15rem', marginBottom: '0.75rem' }}>Información de la clínica</h2>
            {selectedClinic ? (
              <>
                <p><strong>{selectedClinic.name}</strong></p>
                <p className="text-sm text-muted mt-1">{selectedClinic.address}</p>
                <p className="text-sm text-muted">{selectedClinic.phone}</p>
                <div className="mt-2">
                  <p className="text-sm"><strong>Horario</strong></p>
                  <p className="text-sm text-muted">{scheduleSummary(selectedClinic.schedule)}</p>
                </div>
                <div className="mt-2">
                  <p className="text-sm"><strong>Servicios</strong></p>
                  <div className="clinic-services mt-1">
                    {selectedClinic.services.map((s) => <span className="tag" key={s}>{s}</span>)}
                  </div>
                </div>
              </>
            ) : (
              <p className="text-muted">Selecciona una clínica para ver su información.</p>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
