import { useEffect, useMemo, useState } from 'react';
import { useData } from '../context/DataContext';
import ScheduleEditor from '../components/ScheduleEditor';
import { DEFAULT_SCHEDULE, SLOT_MINUTES, scheduleSummary } from '../utils/schedule';

const emptyClinic = { name: '', address: '', phone: '', email: '', description: '', logoUrl: '', slotMinutes: SLOT_MINUTES, services: '', schedule: DEFAULT_SCHEDULE };
const emptyOwner = { name: '', email: '', password: '' };

function ConfirmationBox({ confirmation, title }) {
  if (!confirmation) return null;
  return (
    <div className="alert alert-success mt-2">
      <strong>{title}</strong>
      <p className="text-sm mt-1">Enlace para <strong>{confirmation.email}</strong>:</p>
      <p className="text-sm" style={{ wordBreak: 'break-all' }}><a href={confirmation.link}>{confirmation.link}</a></p>
      <div className="flex gap-1 mt-1" style={{ flexWrap: 'wrap' }}>
        <a className="btn btn-primary btn-sm" href={confirmation.mailto || `mailto:${confirmation.email}?subject=Confirmacion&body=${encodeURIComponent(confirmation.link)}`}>Enviar correo</a>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => navigator.clipboard?.writeText(confirmation.link)}>Copiar enlace</button>
      </div>
      <p className="text-sm text-muted mt-1">En dev: si no hay proveedor de correo configurado, el backend simula el envío y muestra el enlace en consola.</p>
    </div>
  );
}

function serviceNames(clinic) {
  return (clinic.services || []).map((s) => typeof s === 'string' ? s : s.name).filter(Boolean);
}

export default function SuperAdminDashboard() {
  const { clinics, appointments, addClinic, updateClinic, deleteClinic, addClinicAdmin, resendConfirmation, removeUser, getUsers, refreshClinics, refreshAppointments } = useData();
  const [users, setUsers] = useState([]);
  const [clinicForm, setClinicForm] = useState(emptyClinic);
  const [ownerForm, setOwnerForm] = useState(emptyOwner);
  const [editingId, setEditingId] = useState(null);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [confirmation, setConfirmation] = useState(null);
  const [adminForm, setAdminForm] = useState({ name: '', email: '', password: '', clinicId: '' });
  const [saving, setSaving] = useState(false);

  const loadUsers = async () => {
    try { setUsers(await getUsers()); } catch { setUsers([]); }
  };

  useEffect(() => { loadUsers(); }, [clinics.length]);

  const admins = users.filter((u) => u.role === 'admin');
  const patients = users.filter((u) => u.role === 'usuario');
  const stats = useMemo(() => ({ clinics: clinics.length, admins: admins.length, patients: patients.length, appointments: appointments.length }), [clinics, admins, patients, appointments]);
  const clinicName = (id) => clinics.find((c) => c.id === id)?.name || 'Sin asignar';
  const flash = (type, text) => { setMsg({ type, text }); setTimeout(() => setMsg({ type: '', text: '' }), 4000); };

  const handleClinicSubmit = async (e) => {
    e.preventDefault();
    setConfirmation(null);
    const payload = {
      name: clinicForm.name.trim(), address: clinicForm.address.trim(), phone: clinicForm.phone.trim(), email: clinicForm.email.trim(),
      description: clinicForm.description.trim(), logoUrl: clinicForm.logoUrl.trim(), slotMinutes: Number(clinicForm.slotMinutes) || 30,
      schedule: clinicForm.schedule, services: clinicForm.services.split(',').map((s) => s.trim()).filter(Boolean).map((name) => ({ name })),
    };
    if (!payload.name || !payload.address || payload.services.length === 0) { flash('error', 'Nombre, dirección y al menos un servicio son obligatorios.'); return; }

    setSaving(true);
    try {
      if (editingId) {
        const res = await updateClinic(editingId, payload);
        if (!res.ok) { flash('error', res.error); return; }
        flash('success', 'Clínica actualizada.');
      } else {
        if (!ownerForm.name || !ownerForm.email || !ownerForm.password) { flash('error', 'Debes registrar el administrador dueño de la clínica.'); return; }
        if (ownerForm.password.length < 6) { flash('error', 'La contraseña debe tener al menos 6 caracteres.'); return; }
        const res = await addClinic(payload, ownerForm);
        if (!res.ok) { flash('error', res.error); return; }
        setConfirmation(res.confirmation);
        flash('success', 'Clínica creada. Se generó confirmación para el administrador.');
        await loadUsers();
      }
      setClinicForm(emptyClinic); setOwnerForm(emptyOwner); setEditingId(null);
      await refreshClinics();
    } finally { setSaving(false); }
  };

  const startEdit = (c) => {
    setEditingId(c.id);
    setClinicForm({ name: c.name, address: c.address, phone: c.phone || '', email: c.email || '', description: c.description || '', logoUrl: c.logoUrl || '', slotMinutes: c.slotMinutes || 30, services: serviceNames(c).join(', '), schedule: c.schedule || DEFAULT_SCHEDULE });
    setOwnerForm(emptyOwner); setConfirmation(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteClinic = async (id) => {
    if (!window.confirm('¿Eliminar esta clínica? También se eliminarán sus citas y datos asociados.')) return;
    const res = await deleteClinic(id);
    if (!res.ok) { flash('error', res.error); return; }
    flash('success', 'Clínica eliminada.');
    await loadUsers(); await refreshAppointments();
  };

  const handleAdminSubmit = async (e) => {
    e.preventDefault(); setConfirmation(null);
    if (adminForm.password.length < 6) { flash('error', 'La contraseña debe tener al menos 6 caracteres.'); return; }
    const res = await addClinicAdmin(adminForm);
    if (!res.ok) { flash('error', res.error); return; }
    setAdminForm({ name: '', email: '', password: '', clinicId: '' });
    setConfirmation(res.confirmation);
    flash('success', 'Administrador creado. Debe confirmar su cuenta por correo.');
    await loadUsers();
  };

  const handleResend = async (userId) => {
    const res = await resendConfirmation(userId);
    if (!res.ok) { flash('error', res.error); return; }
    setConfirmation(res.confirmation); flash('success', 'Nuevo enlace de confirmación generado.');
  };

  const handleRemoveUser = async (id, name) => {
    if (!window.confirm(`¿Eliminar al usuario "${name}"?`)) return;
    const res = await removeUser(id);
    if (!res.ok) { flash('error', res.error); return; }
    flash('success', 'Usuario eliminado.'); await loadUsers();
  };

  const setCF = (k) => (e) => setClinicForm({ ...clinicForm, [k]: e.target.value });
  const setOF = (k) => (e) => setOwnerForm({ ...ownerForm, [k]: e.target.value });
  const setAF = (k) => (e) => setAdminForm({ ...adminForm, [k]: e.target.value });

  return (
    <div className="page"><div className="container">
      <div className="page-header"><h1>Panel Super Administrador</h1><p>Control general del sistema: clínicas, administradores, horarios y actividad.</p></div>
      {msg.text && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}
      <ConfirmationBox confirmation={confirmation} title="Confirmación por correo electrónico" />

      <div className="stats-grid">
        <div className="card stat-card"><div className="stat-label">Clínicas</div><div className="stat-value">{stats.clinics}</div></div>
        <div className="card stat-card"><div className="stat-label">Admins</div><div className="stat-value">{stats.admins}</div></div>
        <div className="card stat-card"><div className="stat-label">Usuarios</div><div className="stat-value">{stats.patients}</div></div>
        <div className="card stat-card"><div className="stat-label">Citas</div><div className="stat-value">{stats.appointments}</div></div>
      </div>

      <div className="panel-section"><div className="card">
        <div className="card-header"><h2>{editingId ? 'Editar clínica' : 'Crear nueva clínica'}</h2>{editingId && <button className="btn btn-ghost btn-sm" onClick={() => { setEditingId(null); setClinicForm(emptyClinic); setOwnerForm(emptyOwner); }}>Cancelar</button>}</div>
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
            <div className="form-group"><label>Logo (URL)</label><input className="form-control" value={clinicForm.logoUrl} onChange={setCF('logoUrl')} placeholder="https://..." /></div>
            <div className="form-group"><label>Duración de cita (min)</label><select className="form-control" value={clinicForm.slotMinutes} onChange={setCF('slotMinutes')}>{[15,20,30,45,60].map(m => <option key={m} value={m}>{m} minutos</option>)}</select></div>
          </div>
          <div className="form-group"><label>Servicios * (separados por coma)</label><input className="form-control" value={clinicForm.services} onChange={setCF('services')} required /></div>
          <div className="form-group"><label>Descripción</label><textarea className="form-control" value={clinicForm.description} onChange={setCF('description')} /></div>
          <div className="form-group"><label>Horario de atención</label><ScheduleEditor schedule={clinicForm.schedule} onChange={(schedule) => setClinicForm({ ...clinicForm, schedule })} /></div>
          {!editingId && <div className="subsection"><h3 className="subsection-title">Administrador / Dueño de la clínica</h3><p className="text-sm text-muted mb-2">Se creará como pendiente y recibirá confirmación por correo.</p>
            <div className="form-row"><div className="form-group"><label>Nombre *</label><input className="form-control" value={ownerForm.name} onChange={setOF('name')} required={!editingId} /></div><div className="form-group"><label>Correo *</label><input className="form-control" type="email" value={ownerForm.email} onChange={setOF('email')} required={!editingId} /></div></div>
            <div className="form-row"><div className="form-group"><label>Contraseña *</label><input className="form-control" type="password" value={ownerForm.password} onChange={setOF('password')} required={!editingId} /></div></div></div>}
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Crear clínica y administrador'}</button>
        </form>
      </div></div>

      <div className="panel-section"><div className="card"><div className="card-header"><h2>Clínicas registradas</h2></div>
        <div className="table-wrap"><table><thead><tr><th>Clínica</th><th>Horario</th><th>Admins</th><th>Acciones</th></tr></thead><tbody>
          {clinics.map((c) => {
            const clinicAdmins = admins.filter((a) => a.clinicId === c.id);
            return <tr key={c.id}><td><strong>{c.name}</strong><div className="text-sm text-muted">{c.address}</div></td><td className="text-sm">{scheduleSummary(c.schedule)}</td><td className="text-sm">{clinicAdmins.length ? clinicAdmins.map(a => `${a.name} (${a.status})`).join(', ') : 'Sin admins'}</td><td><div className="table-actions"><button className="btn btn-secondary btn-sm" onClick={() => startEdit(c)}>Editar</button><button className="btn btn-danger btn-sm" onClick={() => handleDeleteClinic(c.id)}>Eliminar</button></div></td></tr>;
          })}
        </tbody></table></div>
      </div></div>

      <div className="panel-section"><div className="card"><div className="card-header"><h2>Agregar administrador a clínica</h2></div>
        <p className="text-sm text-muted mb-2">Solo el super admin puede crear administradores de clínica. Recibirán confirmación por correo.</p>
        <form onSubmit={handleAdminSubmit}><div className="inline-form">
          <div className="form-group"><label>Nombre</label><input className="form-control" value={adminForm.name} onChange={setAF('name')} required /></div>
          <div className="form-group"><label>Correo</label><input className="form-control" type="email" value={adminForm.email} onChange={setAF('email')} required /></div>
          <div className="form-group"><label>Contraseña</label><input className="form-control" type="password" value={adminForm.password} onChange={setAF('password')} required /></div>
          <div className="form-group"><label>Clínica</label><select className="form-control" value={adminForm.clinicId} onChange={setAF('clinicId')} required><option value="">Seleccionar</option>{clinics.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div className="form-group"><button type="submit" className="btn btn-primary">Crear admin</button></div>
        </div></form>
      </div></div>

      <div className="panel-section"><div className="card"><div className="card-header"><h2>Administradores y usuarios</h2></div>
        <div className="table-wrap"><table><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Clínica</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
          {users.filter((u) => u.role !== 'super_admin').map((u) => (
            <tr key={u.id}><td>{u.name}</td><td className="text-sm">{u.email}</td><td><span className="badge badge-role">{u.role}</span></td><td className="text-sm">{u.role === 'admin' ? clinicName(u.clinicId) : '—'}</td><td><span className={`badge ${u.status === 'pending' ? 'badge-pendiente' : 'badge-confirmada'}`}>{u.status}</span></td><td><div className="table-actions">{u.status === 'pending' && u.role === 'admin' && <button className="btn btn-secondary btn-sm" onClick={() => handleResend(u.id)}>Reenviar</button>}<button className="btn btn-danger btn-sm" onClick={() => handleRemoveUser(u.id, u.name)}>Eliminar</button></div></td></tr>
          ))}
        </tbody></table></div>
      </div></div>

      <div className="panel-section"><div className="card"><div className="card-header"><h2>Todas las citas</h2></div>
        {appointments.length === 0 ? <div className="empty-state"><p>No hay citas registradas.</p></div> : <div className="table-wrap"><table><thead><tr><th>Paciente</th><th>Clínica</th><th>Servicio</th><th>Fecha</th><th>Hora</th><th>Estado</th></tr></thead><tbody>{appointments.map(a => <tr key={a.id}><td>{a.patientName}</td><td className="text-sm">{clinicName(a.clinicId)}</td><td>{a.service}</td><td>{a.date}</td><td>{a.time}</td><td><span className={`badge badge-${a.status}`}>{a.status}</span></td></tr>)}</tbody></table></div>}
      </div></div>
    </div></div>
  );
}
