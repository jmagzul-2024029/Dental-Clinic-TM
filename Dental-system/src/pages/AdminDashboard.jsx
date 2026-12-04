import { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { DAY_LABELS, generateSlots, getDayKey, scheduleSummary } from '../utils/schedule';

const STATUS_OPTIONS = ['pendiente', 'confirmada', 'completada', 'cancelada'];
const emptyAdmin = { name: '', email: '', password: '' };

function ConfirmationBox({ confirmation }) {
  if (!confirmation) return null;
  return (
    <div className="alert alert-success mt-2">
      <strong>Confirmación por correo generada</strong>
      <p className="text-sm mt-1">Enlace para <strong>{confirmation.email}</strong>:</p>
      <p className="text-sm" style={{ wordBreak: 'break-all' }}><a href={confirmation.link}>{confirmation.link}</a></p>
      <div className="flex gap-1 mt-1" style={{ flexWrap: 'wrap' }}>
        <a className="btn btn-primary btn-sm" href={confirmation.mailto}>Enviar correo</a>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => navigator.clipboard?.writeText(confirmation.link)}>Copiar enlace</button>
      </div>
      <p className="text-sm text-muted mt-1">Demo: usa el botón para abrir tu cliente de correo o copia el enlace de confirmación.</p>
    </div>
  );
}

export default function AdminDashboard() {
  const { currentUser, users } = useAuth();
  const { clinics, appointments, updateAppointment, addClinicAdmin, resendConfirmation, removeUser } = useData();

  const clinic = clinics.find((c) => c.id === currentUser.clinicId);
  const [adminForm, setAdminForm] = useState(emptyAdmin);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [confirmation, setConfirmation] = useState(null);
  const [agendaDate, setAgendaDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [statusFilter, setStatusFilter] = useState('todas');

  const clinicAppointments = useMemo(
    () =>
      appointments
        .filter((a) => a.clinicId === currentUser.clinicId)
        .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
    [appointments, currentUser.clinicId],
  );

  const clinicAdmins = users.filter((u) => u.role === 'admin' && u.clinicId === currentUser.clinicId);

  const counts = useMemo(() => {
    const c = { total: clinicAppointments.length, pendiente: 0, confirmada: 0, completada: 0, cancelada: 0 };
    clinicAppointments.forEach((a) => { if (c[a.status] !== undefined) c[a.status] += 1; });
    return c;
  }, [clinicAppointments]);

  const filteredAppointments = useMemo(() => {
    const base = statusFilter === 'todas' ? clinicAppointments : clinicAppointments.filter((a) => a.status === statusFilter);
    return [...base].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  }, [clinicAppointments, statusFilter]);

  const agendaSlots = useMemo(() => {
    if (!clinic || !agendaDate) return [];
    const slots = generateSlots(clinic, agendaDate, clinic.slotMinutes || 30);
    return slots.map((time) => {
      const apt = clinicAppointments.find((a) => a.date === agendaDate && a.time === time && a.status !== 'cancelada');
      return { time, appointment: apt || null };
    });
  }, [clinic, agendaDate, clinicAppointments]);

  const flash = (type, text) => { setMsg({ type, text }); setTimeout(() => setMsg({ type: '', text: '' }), 3500); };

  if (!clinic) {
    return (
      <div className="page"><div className="container"><div className="alert alert-error">Tu cuenta de administrador no tiene una clínica asignada. Contacta al super administrador.</div></div></div>
    );
  }

  const handleAddAdmin = (e) => {
    e.preventDefault();
    setConfirmation(null);
    if (adminForm.password.length < 6) { flash('error', 'La contraseña debe tener al menos 6 caracteres.'); return; }
    const res = addClinicAdmin({ ...adminForm, clinicId: clinic.id });
    if (!res.ok) { flash('error', res.error); return; }
    setAdminForm(emptyAdmin);
    setConfirmation(res.confirmation);
    flash('success', 'Administrador creado. Debe confirmar su cuenta por correo electrónico.');
  };

  const handleResend = (userId) => {
    const res = resendConfirmation(userId);
    if (!res.ok) { flash('error', res.error); return; }
    setConfirmation(res.confirmation);
    flash('success', 'Nuevo enlace de confirmación generado.');
  };

  const handleRemoveAdmin = (id, name) => {
    if (id === currentUser.id) { flash('error', 'No puedes eliminar tu propia cuenta.'); return; }
    if (window.confirm(`¿Eliminar al administrador "${name}"?`)) {
      removeUser(id);
      flash('success', 'Administrador eliminado.');
    }
  };

  const dayKey = agendaDate ? getDayKey(agendaDate) : null;
  const dayLabel = dayKey ? DAY_LABELS[dayKey] : '';
  const dayConfig = dayKey ? clinic.schedule?.[dayKey] : null;

  return (
    <div className="page">
      <div className="container">
        <div className="page-header">
          <h1>Panel de administración</h1>
          <p>Clínica: <strong>{clinic.name}</strong>. Gestiona citas, agenda y administradores de tu clínica.</p>
        </div>

        {msg.text && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}
        <ConfirmationBox confirmation={confirmation} />

        <div className="stats-grid">
          <div className="card stat-card"><div className="stat-label">Total citas</div><div className="stat-value">{counts.total}</div><div className="stat-detail">En la clínica</div></div>
          <div className="card stat-card"><div className="stat-label">Pendientes</div><div className="stat-value">{counts.pendiente}</div><div className="stat-detail">Por confirmar</div></div>
          <div className="card stat-card"><div className="stat-label">Confirmadas</div><div className="stat-value">{counts.confirmada}</div><div className="stat-detail">Agendadas</div></div>
          <div className="card stat-card"><div className="stat-label">Completadas</div><div className="stat-value">{counts.completada}</div><div className="stat-detail">Atendidas</div></div>
        </div>

        <div className="panel-section">
          <div className="card">
            <div className="card-header"><h2>Información de la clínica</h2></div>
            <div className="grid-2">
              <div><p className="text-sm text-muted">Dirección</p><p>{clinic.address}</p></div>
              <div><p className="text-sm text-muted">Contacto</p><p>{clinic.phone} · {clinic.email}</p></div>
              <div><p className="text-sm text-muted">Horario general</p><p>{scheduleSummary(clinic.schedule)}</p></div>
              <div><p className="text-sm text-muted">Duración por cita</p><p>{clinic.slotMinutes || 30} minutos</p></div>
            </div>
            <div className="mt-2">
              <p className="text-sm text-muted">Servicios</p>
              <div className="clinic-services mt-1">{clinic.services.map((s) => <span className="tag" key={s}>{s}</span>)}</div>
            </div>
          </div>
        </div>

        <div className="panel-section">
          <div className="card">
            <div className="card-header">
              <h2>Agenda del día</h2>
              <div className="flex gap-1" style={{ alignItems: 'center' }}>
                <label htmlFor="agenda-date" className="text-sm text-muted">Fecha:</label>
                <input id="agenda-date" type="date" className="form-control" style={{ width: 'auto' }} value={agendaDate} onChange={(e) => setAgendaDate(e.target.value)} />
              </div>
            </div>
            <p className="text-sm text-muted mb-2">
              {dayLabel}: {dayConfig?.active ? `${dayConfig.start} - ${dayConfig.end}` : 'Cerrado'}
            </p>
            {!dayConfig?.active ? (
              <div className="empty-state"><p>La clínica no atiende este día.</p></div>
            ) : (
              <div className="agenda-grid">
                {agendaSlots.map(({ time, appointment }) => (
                  <div key={time} className={`agenda-slot ${appointment ? 'agenda-slot-busy' : 'agenda-slot-free'}`}>
                    <div className="agenda-time">{time}</div>
                    <div className="agenda-info">
                      {appointment ? (
                        <>
                          <strong>{appointment.patientName}</strong>
                          <span className="text-sm text-muted">{appointment.service} · </span>
                          <span className={`badge badge-${appointment.status}`}>{appointment.status}</span>
                        </>
                      ) : (
                        <span className="text-muted text-sm">Disponible</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="panel-section">
          <div className="card">
            <div className="card-header">
              <h2>Citas de la clínica</h2>
              <select className="form-control" style={{ width: 'auto' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="todas">Todas</option>
                {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            {filteredAppointments.length === 0 ? (
              <div className="empty-state"><p>No hay citas para el filtro seleccionado.</p></div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Paciente</th><th>Contacto</th><th>Servicio</th><th>Fecha</th><th>Hora</th><th>Estado</th></tr></thead>
                  <tbody>
                    {filteredAppointments.map((a) => (
                      <tr key={a.id}>
                        <td>{a.patientName}</td>
                        <td className="text-sm text-muted">{a.patientEmail}</td>
                        <td>{a.service}</td>
                        <td>{a.date}</td>
                        <td>{a.time}</td>
                        <td>
                          <select className="status-select" value={a.status} onChange={(e) => updateAppointment(a.id, { status: e.target.value })}>
                            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="panel-section">
          <div className="card">
            <div className="card-header"><h2>Administradores de esta clínica</h2></div>
            <p className="text-sm text-muted mb-2">Puedes agregar más administradores para tu clínica. Recibirán un correo de confirmación para activar su cuenta.</p>
            <form onSubmit={handleAddAdmin} className="mb-3">
              <div className="inline-form">
                <div className="form-group"><label>Nombre</label><input className="form-control" value={adminForm.name} onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })} required /></div>
                <div className="form-group"><label>Correo</label><input className="form-control" type="email" value={adminForm.email} onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })} required /></div>
                <div className="form-group"><label>Contraseña</label><input className="form-control" type="password" value={adminForm.password} onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })} required /></div>
                <div className="form-group"><button type="submit" className="btn btn-primary">Agregar admin</button></div>
              </div>
            </form>

            <div className="table-wrap">
              <table>
                <thead><tr><th>Nombre</th><th>Correo</th><th>Estado</th><th>Acciones</th></tr></thead>
                <tbody>
                  {clinicAdmins.map((u) => (
                    <tr key={u.id}>
                      <td>{u.name}{u.id === currentUser.id ? ' (tú)' : ''}</td>
                      <td className="text-sm">{u.email}</td>
                      <td><span className={`badge ${u.status === 'pending' ? 'badge-pendiente' : 'badge-confirmada'}`}>{u.status === 'pending' ? 'pendiente' : 'activo'}</span></td>
                      <td>
                        <div className="table-actions">
                          {u.status === 'pending' && <button className="btn btn-secondary btn-sm" onClick={() => handleResend(u.id)}>Reenviar</button>}
                          {u.id !== currentUser.id && <button className="btn btn-danger btn-sm" onClick={() => handleRemoveAdmin(u.id, u.name)}>Eliminar</button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
