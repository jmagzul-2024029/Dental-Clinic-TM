import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { api } from '../api/client';
import { scheduleSummary } from '../utils/schedule';

export default function ClinicDetail() {
  const { id } = useParams();
  const { clinics } = useData();
  const clinic = clinics.find((c) => c.id === id);
  const [staff, setStaff] = useState([]);

  useEffect(() => {
    if (!id) return;
    api(`/staff?clinicId=${id}`).then((d) => setStaff(d.staff || [])).catch(() => setStaff([]));
  }, [id]);

  if (!clinic) {
    return (
      <div className="page"><div className="container"><div className="empty-state card"><div className="empty-icon">🔍</div><h3>Clínica no encontrada</h3><p>La clínica que buscas no existe o fue eliminada.</p><Link to="/clinicas" className="btn btn-primary mt-2">Ver clínicas</Link></div></div></div>
    );
  }

  return (
    <div className="page">
      <div className="container">
        <div className="page-header">
          <p className="text-sm text-muted mb-2"><Link to="/clinicas">Clínicas</Link> / {clinic.name}</p>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
            {clinic.logoUrl && <img src={clinic.logoUrl} alt={`Logo ${clinic.name}`} style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 12, border: '1px solid var(--border-light)' }} />}
            <div><h1>{clinic.name}</h1><p>{clinic.description}</p></div>
          </div>
        </div>

        <div className="detail-grid">
          <div className="card detail-info">
            <div className="card-header"><h2>Información de la clínica</h2></div>
            <dl>
              <div><dt>Dirección</dt><dd>{clinic.address}</dd></div>
              <div><dt>Teléfono</dt><dd>{clinic.phone}</dd></div>
              <div><dt>Correo</dt><dd>{clinic.email}</dd></div>
              <div><dt>Horario</dt><dd>{scheduleSummary(clinic.schedule)}</dd></div>
            </dl>
            <div className="mt-3"><Link to={`/agendar/${clinic.id}`} className="btn btn-primary">Agendar cita en esta clínica</Link></div>
          </div>

          <div className="card">
            <div className="card-header"><h2>Servicios</h2></div>
            <ul className="service-list">
              {(clinic.services || []).map((s) => { const name = typeof s === 'string' ? s : s.name; return <li key={name}>{name}</li>; })}
            </ul>
          </div>
        </div>

        <div className="panel-section mt-3">
          <div className="card">
            <div className="card-header"><h2>Equipo de trabajo</h2></div>
            {staff.length === 0 ? (
              <p className="text-muted">Esta clínica aún no ha registrado su equipo.</p>
            ) : (
              <div className="grid-3">
                {staff.map((m) => (
                  <div key={m.id} className="card" style={{ padding: '1rem' }}>
                    {m.photoUrl && <img src={m.photoUrl} alt={m.name} style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: '50%', marginBottom: '0.75rem' }} />}
                    <h3 style={{ fontSize: '1rem', marginBottom: '0.15rem' }}>{m.name}</h3>
                    <p className="text-sm" style={{ color: 'var(--primary-dark)', fontWeight: 600 }}>{m.role}</p>
                    {m.specialty && <p className="text-sm text-muted">{m.specialty}</p>}
                    {m.bio && <p className="text-sm text-muted mt-1">{m.bio}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
