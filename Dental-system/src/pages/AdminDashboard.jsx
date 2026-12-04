import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { api } from '../api/client';
import { DAY_LABELS, generateSlots, getDayKey, scheduleSummary } from '../utils/schedule';

const STATUS_OPTIONS = ['pendiente', 'confirmada', 'completada', 'cancelada'];
const emptyStaff = { name: '', role: '', specialty: '', bio: '', photoUrl: '' };

export default function AdminDashboard() {
  const { currentUser } = useAuth();
  const { clinics, appointments, updateAppointmentStatus, refreshAppointments } = useData();
  const clinic = clinics.find((c) => c.id === currentUser.clinicId);

  const [admins, setAdmins] = useState([]);
  const [staff, setStaff] = useState([]);
  const [staffForm, setStaffForm] = useState(emptyStaff);
  const [editingStaff, setEditingStaff] = useState(null);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [agendaDate, setAgendaDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [statusFilter, setStatusFilter] = useState('todas');

  const loadAdmins = async () => {
    try { const d = await api('/users/clinic-admins/me'); setAdmins(d.users || []); } catch { setAdmins([]); }
  };
  const loadStaff = async () => {
    if (!currentUser.clinicId) return;
    try { const d = await api(`/staff?clinicId=${currentUser.clinicId}`); setStaff(d.staff || []); } catch { setStaff([]); }
  };

  useEffect(() => { loadAdmins(); loadStaff(); }, [currentUser.clinicId]);

  const clinicAppointments = useMemo(() => appointments.filter((a) => a.clinicId === currentUser.clinicId).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)), [appointments, currentUser.clinicId]);
  const counts = useMemo(() => { const c={total:clinicAppointments.length,pendiente:0,confirmada:0,completada:0,cancelada:0}; clinicAppointments.forEach(a=>{ if(c[a.status]!==undefined) c[a.status]+=1; }); return c; }, [clinicAppointments]);
  const filteredAppointments = useMemo(() => { const base = statusFilter==='todas' ? clinicAppointments : clinicAppointments.filter(a=>a.status===statusFilter); return [...base].sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)); }, [clinicAppointments, statusFilter]);
  const agendaSlots = useMemo(() => {
    if (!clinic || !agendaDate) return [];
    const slots = generateSlots(clinic.schedule, agendaDate, clinic.slotMinutes || 30);
    return slots.map((time) => ({ time, appointment: clinicAppointments.find((a) => a.date === agendaDate && a.time === time && a.status !== 'cancelada') || null }));
  }, [clinic, agendaDate, clinicAppointments]);

  const flash = (type, text) => { setMsg({ type, text }); setTimeout(() => setMsg({ type: '', text: '' }), 3500); };

  if (!clinic) return <div className="page"><div className="container"><div className="alert alert-error">Tu cuenta no tiene una clínica asignada.</div></div></div>;

  const dayKey = agendaDate ? getDayKey(agendaDate) : null;
  const dayConfig = dayKey ? clinic.schedule?.[dayKey] : null;

  const handleStatus = async (id, status) => {
    const res = await updateAppointmentStatus(id, status);
    if (!res.ok) flash('error', res.error);
  };

  const saveStaff = async (e) => {
    e.preventDefault();
    try {
      if (editingStaff) {
        await api(`/staff/${editingStaff}`, { method: 'PUT', body: JSON.stringify(staffForm) });
        flash('success', 'Miembro actualizado.');
      } else {
        await api('/staff', { method: 'POST', body: JSON.stringify({ ...staffForm, clinicId: clinic.id }) });
        flash('success', 'Miembro agregado al equipo.');
      }
      setStaffForm(emptyStaff); setEditingStaff(null); loadStaff();
    } catch (err) { flash('error', err.message); }
  };

  const editStaff = (m) => { setEditingStaff(m.id); setStaffForm({ name: m.name, role: m.role, specialty: m.specialty || '', bio: m.bio || '', photoUrl: m.photoUrl || '' }); };
  const deleteStaff = async (id) => { if (!window.confirm('¿Eliminar miembro del equipo?')) return; try { await api(`/staff/${id}`, { method: 'DELETE' }); flash('success', 'Miembro eliminado.'); loadStaff(); } catch (err) { flash('error', err.message); } };

  return (
    <div className="page"><div className="container">
      <div className="page-header"><h1>Panel de administración</h1><p>Clínica: <strong>{clinic.name}</strong></p></div>
      {msg.text && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      <div className="stats-grid">
        <div className="card stat-card"><div className="stat-label">Total</div><div className="stat-value">{counts.total}</div></div>
        <div className="card stat-card"><div className="stat-label">Pendientes</div><div className="stat-value">{counts.pendiente}</div></div>
        <div className="card stat-card"><div className="stat-label">Confirmadas</div><div className="stat-value">{counts.confirmada}</div></div>
        <div className="card stat-card"><div className="stat-label">Completadas</div><div className="stat-value">{counts.completada}</div></div>
      </div>

      <div className="panel-section"><div className="card"><div className="card-header"><h2>Mi clínica</h2></div>
        <div className="grid-2">
          <div><p className="text-sm text-muted">Dirección</p><p>{clinic.address}</p></div>
          <div><p className="text-sm text-muted">Contacto</p><p>{clinic.phone} · {clinic.email}</p></div>
          <div><p className="text-sm text-muted">Horario</p><p>{scheduleSummary(clinic.schedule)}</p></div>
          <div><p className="text-sm text-muted">Servicios</p><p>{(clinic.services||[]).map(s=>typeof s==='string'?s:s.name).join(', ')}</p></div>
        </div>
      </div></div>

      <div className="panel-section"><div className="card"><div className="card-header"><h2>Agenda del día</h2><input type="date" className="form-control" style={{width:'auto'}} value={agendaDate} onChange={(e)=>setAgendaDate(e.target.value)} /></div>
        <p className="text-sm text-muted mb-2">{dayKey ? DAY_LABELS[dayKey] : ''}: {dayConfig?.active ? `${dayConfig.start} - ${dayConfig.end}` : 'Cerrado'}</p>
        {!dayConfig?.active ? <div className="empty-state"><p>La clínica no atiende este día.</p></div> : <div className="agenda-grid">{agendaSlots.map(({time, appointment}) => <div key={time} className={`agenda-slot ${appointment ? 'agenda-slot-busy' : 'agenda-slot-free'}`}><div className="agenda-time">{time}</div><div className="agenda-info">{appointment ? <><strong>{appointment.patientName}</strong><span className="text-sm text-muted">{appointment.service}</span><span className={`badge badge-${appointment.status}`}>{appointment.status}</span></> : <span className="text-sm text-muted">Disponible</span>}</div></div>)}</div>}
      </div></div>

      <div className="panel-section"><div className="card"><div className="card-header"><h2>Citas</h2><select className="form-control" style={{width:'auto'}} value={statusFilter} onChange={(e)=>setStatusFilter(e.target.value)}><option value="todas">Todas</option>{STATUS_OPTIONS.map(s=> <option key={s} value={s}>{s}</option>)}</select></div>
        <div className="table-wrap"><table><thead><tr><th>Paciente</th><th>Servicio</th><th>Fecha</th><th>Hora</th><th>Estado</th></tr></thead><tbody>
          {filteredAppointments.map(a => <tr key={a.id}><td>{a.patientName}<div className="text-sm text-muted">{a.patientEmail}</div></td><td>{a.service}</td><td>{a.date}</td><td>{a.time}</td><td><select className="status-select" value={a.status} onChange={(e)=>handleStatus(a.id, e.target.value)}>{STATUS_OPTIONS.map(s=> <option key={s} value={s}>{s}</option>)}</select></td></tr>)}
        </tbody></table></div>
      </div></div>

      <div className="panel-section"><div className="card"><div className="card-header"><h2>Equipo de trabajo</h2></div>
        <form onSubmit={saveStaff} className="mb-3"><div className="inline-form">
          <div className="form-group"><label>Nombre</label><input className="form-control" value={staffForm.name} onChange={(e)=>setStaffForm({...staffForm,name:e.target.value})} required /></div>
          <div className="form-group"><label>Rol</label><input className="form-control" value={staffForm.role} onChange={(e)=>setStaffForm({...staffForm,role:e.target.value})} placeholder="Doctor, Enfermero..." required /></div>
          <div className="form-group"><label>Especialidad</label><input className="form-control" value={staffForm.specialty} onChange={(e)=>setStaffForm({...staffForm,specialty:e.target.value})} /></div>
          <div className="form-group"><label>Foto URL</label><input className="form-control" value={staffForm.photoUrl} onChange={(e)=>setStaffForm({...staffForm,photoUrl:e.target.value})} /></div>
          <div className="form-group"><button className="btn btn-primary" type="submit">{editingStaff ? 'Actualizar' : 'Agregar'}</button>{editingStaff && <button type="button" className="btn btn-ghost btn-sm" onClick={()=>{setEditingStaff(null);setStaffForm(emptyStaff);}}>Cancelar</button>}</div>
        </div></form>
        <div className="table-wrap"><table><thead><tr><th>Nombre</th><th>Rol</th><th>Especialidad</th><th>Acciones</th></tr></thead><tbody>
          {staff.map(m => <tr key={m.id}><td>{m.name}</td><td>{m.role}</td><td>{m.specialty || '—'}</td><td><div className="table-actions"><button className="btn btn-secondary btn-sm" onClick={()=>editStaff(m)}>Editar</button><button className="btn btn-danger btn-sm" onClick={()=>deleteStaff(m.id)}>Eliminar</button></div></td></tr>)}
          {staff.length===0 && <tr><td colSpan="4" className="text-muted">Sin miembros registrados.</td></tr>}
        </tbody></table></div>
      </div></div>

      <div className="panel-section"><div className="card"><div className="card-header"><h2>Administradores de la clínica</h2></div>
        <p className="text-sm text-muted mb-2">Solo el super administrador puede agregar o eliminar administradores de clínica.</p>
        <div className="table-wrap"><table><thead><tr><th>Nombre</th><th>Correo</th><th>Estado</th></tr></thead><tbody>
          {admins.map(a => <tr key={a.id}><td>{a.name}{a.id===currentUser.id?' (tú)':''}</td><td>{a.email}</td><td><span className={`badge ${a.status==='pending'?'badge-pendiente':'badge-confirmada'}`}>{a.status}</span></td></tr>)}
        </tbody></table></div>
      </div></div>

    </div></div>
  );
}
