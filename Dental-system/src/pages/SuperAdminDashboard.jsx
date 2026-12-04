import { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import ScheduleEditor from '../components/ScheduleEditor';
import { DEFAULT_SCHEDULE, SLOT_MINUTES, scheduleSummary } from '../utils/schedule';

const emptyClinic = {
  name: '', address: '', phone: '', email: '', description: '',
  slotMinutes: SLOT_MINUTES,
  services: '',
  schedule: DEFAULT_SCHEDULE,
};
const emptyOwner = { name: '', email: '', password: '' };
const emptyAdmin = { name: '', email: '', password: '', clinicId: '' };

function ConfirmationBox({ confirmation, title }) {
  if (!confirmation) return null;
  return (
    <div className="alert alert-success" style={{ marginTop: '1rem' }}>
      <strong>{title}</strong>
      <p className="text-sm mt-1">Se generó un enlace de confirmación para <strong>{confirmation.email}</strong>.</p>
      <p className="text-sm mt-1" style={{ wordBreak: 'break-all' }}>
        Enlace: <a href={confirmation.link}>{confirmation.link}</a>
      </p>
      <div className="flex gap-1 mt-1" style={{ flexWrap: 'wrap' }}>
        <a className="btn btn-primary btn-sm" href={confirmation.mailto}>Enviar correo de confirmación</a>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => navigator.clipboard?.writeText(confirmation.link)}
        >
          Copiar enlace
        </button>
      </div>
      <p className="text-sm text-muted mt-1">
        Nota: en este entorno demo no se envía correo automáticamente; usa el botón para abrir tu cliente de correo o copia el enlace.
      </p>
    </div>
  );
}

export default function SuperAdminDashboard() {
  const { users } = useAuth();
  const { clinics, appointments, addClinic, updateClinic, deleteClinic, addClinicAdmin, resendConfirmation, removeUser } = useData();

  const [clinicForm, setClinicForm] = useState(emptyClinic);
  const [ownerForm, setOwnerForm] = useState(emptyOwner);
  const [editingId, setEditingId] = useState(null);
  const [adminForm, setAdminForm] = useState(emptyAdmin);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [lastConfirmation, setLastConfirmation] = useState(null);

  const admins = users.filter((u) => u.role === 'admin');
  const patients = users.filter((u) => u.role === 'usuario');

  const stats = useMemo(() => ({
    clinics: clinics.length,
    admins: admins.length,
    patients: patients.length,
    appointments: appointments.length,
  }), [clinics, admins, patients, appointments]);

  const clinicName = (id) => clinics.find((c) => c.id === id)?.name || 'Sin asignar';
  const flash = (type, text) => { setMsg({ type, text }); setTimeout(() => setMsg({ type: '', text: '' }), 4000); };

  const handleClinicSubmit = (e) => {
    e.preventDefault();
    setLastConfirmation(null);
    const payload = {
      name: clinicForm.name.trim(),
      address: clinicForm.address.trim(),
      phone: clinicForm.phone.trim(),
      email: clinicForm.email.trim(),
      description: clinicForm.description.trim(),
      slotMinutes: Number(clinicForm.slotMinutes) || 30,
      schedule: clinicForm.schedule,
      services: clinicForm.services.split(',').map((s) => s.trim()).filter(Boolean),
    };
    if (!payload.name || !payload.address || payload.services.length === 0) {
      flash('error', 'Nombre, dirección y al menos un servicio son obligatorios.');
      return;
    }

    if (editingId) {
      updateClinic(editingId, payload);
      flash('success', 'Clínica actualizada.');
      setClinicForm(emptyClinic);
      setOwnerForm(emptyOwner);
      setEditingId(null);
      return;
    }

    if (!ownerForm.name || !ownerForm.email || !ownerForm.password) {
      flash('error', 'Debes registrar el administrador/dueño de la clínica (nombre, correo y contraseña).');
      return;
    }
    if (ownerForm.password.length < 6) {
      flash('error', 'La contraseña del administrador debe tener al menos 6 caracteres.');
      return;
    }

    const res = addClinic(payload, ownerForm);
    if (!res.ok) { flash('error', res.error); return; }
    setClinicForm(emptyClinic);
    setOwnerForm(emptyOwner);
    setLastConfirmation(res.confirmation);
    flash('success', 'Clínica creada. Se generó la confirmación por correo para el administrador.');
  };

  const startEdit = (clinic) => {
    setEditingId(clinic.id);
    setClinicForm({
      name: clinic.name, address: clinic.address, phone: clinic.phone || '', email: clinic.email || '',
      description: clinic.description || '', slotMinutes: clinic.slotMinutes || 30,
      services: (clinic.services || []).join(', '), schedule: clinic.schedule || DEFAULT_SCHEDULE,
    });
    setOwnerForm(emptyOwner);
    setLastConfirmation(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteClinic = (id) => {
    if (window.confirm('¿Eliminar esta clínica? También se eliminarán sus citas y se desasignarán sus administradores.')) {
      deleteClinic(id);
      flash('success', 'Clínica eliminada.');
    }
  };

  const handleAdminSubmit = (e) => {
    e.preventDefault();
    setLastConfirmation(null);
    if (!adminForm.clinicId) { flash('error', 'Selecciona una clínica para el administrador.'); return; }
    if (adminForm.password.length < 6) { flash('error', 'La contraseña debe tener al menos 6 caracteres.'); return; }
    const res = addClinicAdmin(adminForm);
    if (!res.ok) { flash('error', res.error); return; }
    setAdminForm(emptyAdmin);
    setLastConfirmation(res.confirmation);
    flash('success', 'Administrador creado. Debe confirmar su cuenta por correo.');
  };

  const handleResend = (userId) => {
    const res = resendConfirmation(userId);
    if (!res.ok) { flash('error', res.error); return; }
    setLastConfirmation(res.confirmation);
    flash('success', 'Se generó un nuevo enlace de confirmación.');
  };

  const handleRemoveUser = (id, name) => {
    if (window.confirm(`¿Eliminar al usuario "${name}"?`)) {
      removeUser(id);
      flash('success', 'Usuario eliminado.');
    }
  };

  const setCF = (k) => (e) => setClinicForm({ ...clinicForm, [k]: e.target.value });
  const setOF = (k) => (e) => setOwnerForm({ ...ownerForm, [k]: e.target.value });
  const setAF = (k) => (e) => setAdminForm({ ...adminForm, [k]: e.target.value });

  return (
    <div className="page">
      <div className="container">
        <div className="page-header">
          <h1>Panel Super Administrador</h1>
          <p>Control general del sistema: clínicas, administradores, horarios y actividad.</p>
        </div>

        {msg.text && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}
        <ConfirmationBox confirmation={lastConfirmation} title="Confirmación por correo electrónico" />

        <div className="stats-grid">
          <div className="card stat-card"><div className="stat-label">Clínicas</div><div className="stat-value">{stats.clinics}</div><div className="stat-detail">Registradas</div></div>
          <div className="card stat-card"><div className="stat-label">Admins</div><div className="stat-value">{stats.admins}</div><div className="stat-detail">Administradores de clínica</div></div>
          <div className="card stat-card"><div className="stat-label">Usuarios</div><div className="stat-value">{stats.patients}</div><div className="stat-detail">Pacientes registrados</div></div>
          <div className="card stat-card"><div className="stat-label">Citas</div><div className="stat-value">{stats.appointments}</div><div className="stat-detail">Total en el sistema</div></div>
        </div>

        <div className="panel-section">
          <div className="card">
            <div className="card-header">
              <h2>{editingId ? 'Editar clínica' : 'Crear nueva clínica'}</h2>
              {editingId && <button className="btn btn-ghost btn-sm" onClick={() => { setEditingId(null); setClinicForm(emptyClinic); setOwnerForm(emptyOwner); }}>Cancelar edición</button>}
            </div>
            <form onSubmit={handleClinicSubmit}>
              <div className="form-row">
                <div className="form-group"><label>Nombre de clínica *</label><input className="form-control" value={clinicForm.name} onChange={setCF('name')} required /></div>
                <div className="form-group"><label>Correo de clínica</label><input className="form-control" type="email" value={clinicForm.email} onChange={setCF('email')} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Dirección *</label><input className="form-control" value={clinicForm.address} onChange={setCF('address')} required /></div>
                <div className="form-group"><label>Teléfono</label><input className="form-control" value={clinicForm.phone} onChange={setCF('phone')} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Duración de cita (minutos)</label>
                  <select className="form-control" value={clinicForm.slotMinutes} onChange={setCF('slotMinutes')}>
                    {[15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{m} minutos</option>)}
                  </select>
                </div>
                <div className="form-group"><label>Servicios * (separados por coma)</label><input className="form-control" value={clinicForm.services} onChange={setCF('services')} placeholder="Limpieza, Ortodoncia, Implantes" required /></div>
              </div>
              <div className="form-group"><label>Descripción</label><textarea className="form-control" value={clinicForm.description} onChange={setCF('description')} /></div>

              <div className="form-group">
                <label>Horario de atención por día *</label>
                <p className="text-sm text-muted mb-2">Define los días y horas en que la clínica recibe citas. El sistema solo permitirá agendar dentro de estos rangos.</p>
                <ScheduleEditor schedule={clinicForm.schedule} onChange={(schedule) => setClinicForm({ ...clinicForm, schedule })} />
              </div>

              {!editingId && (
                <div className="subsection">
                  <h3 className="subsection-title">Administrador / Dueño de la clínica</h3>
                  <p className="text-sm text-muted mb-2">Este usuario será el administrador inicial de la clínica. Recibirá confirmación por correo electrónico.</p>
                  <div className="form-row">
                    <div className="form-group"><label>Nombre del administrador *</label><input className="form-control" value={ownerForm.name} onChange={setOF('name')} required={!editingId} /></div>
                    <div className="form-group"><label>Correo del administrador *</label><input className="form-control" type="email" value={ownerForm.email} onChange={setOF('email')} required={!editingId} /></div>
                  </div>
                  <div className="form-row">
                    <div className="form-group"><label>Contraseña *</label><input className="form-control" type="password" value={ownerForm.password} onChange={setOF('password')} required={!editingId} placeholder="Mínimo 6 caracteres" /></div>
                  </div>
                </div>
              )}

              <button type="submit" className="btn btn-primary">{editingId ? 'Guardar cambios' : 'Crear clínica y administrador'}</button>
            </form>
          </div>
        </div>

        <div className="panel-section">
          <div className="card">
            <div className="card-header"><h2>Clínicas registradas</h2></div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Nombre</th><th>Dirección</th><th>Horario</th><th>Servicios</th><th>Acciones</th></tr></thead>
                <tbody>
                  {clinics.map((c) => (
                    <tr key={c.id}>
                      <td><strong>{c.name}</strong><div className="text-sm text-muted">{c.phone}</div></td>
                      <td className="text-sm">{c.address}</td>
                      <td className="text-sm">{scheduleSummary(c.schedule)}</td>
                      <td className="text-sm">{c.services.length} servicios</td>
                      <td>
                        <div className="table-actions">
                          <button className="btn btn-secondary btn-sm" onClick={() => startEdit(c)}>Editar</button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDeleteClinic(c.id)}>Eliminar</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="panel-section">
          <div className="card">
            <div className="card-header"><h2>Agregar administrador a una clínica</h2></div>
            <p className="text-sm text-muted mb-2">Crea administradores adicionales para cualquier clínica. El administrador recibirá un correo de confirmación.</p>
            <form onSubmit={handleAdminSubmit}>
              <div className="inline-form">
                <div className="form-group"><label>Nombre</label><input className="form-control" value={adminForm.name} onChange={setAF('name')} required /></div>
                <div className="form-group"><label>Correo</label><input className="form-control" type="email" value={adminForm.email} onChange={setAF('email')} required /></div>
                <div className="form-group"><label>Contraseña</label><input className="form-control" type="password" value={adminForm.password} onChange={setAF('password')} required /></div>
                <div className="form-group">
                  <label>Clínica</label>
                  <select className="form-control" value={adminForm.clinicId} onChange={setAF('clinicId')} required>
                    <option value="">Seleccionar</option>
                    {clinics.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group"><button type="submit" className="btn btn-primary">Crear admin</button></div>
              </div>
            </form>
          </div>
        </div>

        <div className="panel-section">
          <div className="card">
            <div className="card-header"><h2>Administradores y usuarios</h2></div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Clínica</th><th>Estado</th><th>Acciones</th></tr></thead>
                <tbody>
                  {users.filter((u) => u.role !== 'super_admin').map((u) => (
                    <tr key={u.id}>
                      <td>{u.name}</td>
                      <td className="text-sm">{u.email}</td>
                      <td><span className="badge badge-role">{u.role === 'admin' ? 'admin' : 'usuario'}</span></td>
                      <td className="text-sm">{u.role === 'admin' ? clinicName(u.clinicId) : '—'}</td>
                      <td>
                        <span className={`badge ${u.status === 'pending' ? 'badge-pendiente' : 'badge-confirmada'}`}>
                          {u.status === 'pending' ? 'pendiente' : 'activo'}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          {u.status === 'pending' && u.role === 'admin' && (
                            <button className="btn btn-secondary btn-sm" onClick={() => handleResend(u.id)}>Reenviar confirmación</button>
                          )}
                          <button className="btn btn-danger btn-sm" onClick={() => handleRemoveUser(u.id, u.name)}>Eliminar</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="panel-section">
          <div className="card">
            <div className="card-header"><h2>Todas las citas</h2></div>
            {appointments.length === 0 ? (
              <div className="empty-state"><p>No hay citas registradas.</p></div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Paciente</th><th>Clínica</th><th>Servicio</th><th>Fecha</th><th>Hora</th><th>Estado</th></tr></thead>
                  <tbody>
                    {appointments.map((a) => (
                      <tr key={a.id}>
                        <td>{a.patientName}</td>
                        <td className="text-sm">{clinicName(a.clinicId)}</td>
                        <td>{a.service}</td>
                        <td>{a.date}</td>
                        <td>{a.time}</td>
                        <td><span className={`badge badge-${a.status}`}>{a.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
