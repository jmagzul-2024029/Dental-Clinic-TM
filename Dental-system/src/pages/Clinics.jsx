import { Link } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { scheduleSummary } from '../utils/schedule';

export default function Clinics() {
  const { clinics } = useData();

  return (
    <div className="page">
      <div className="container">
        <div className="page-header">
          <h1>Nuestras clínicas</h1>
          <p>Explora nuestras sedes, conoce sus servicios y agenda tu cita.</p>
        </div>

        {clinics.length === 0 ? (
          <div className="empty-state card">
            <div className="empty-icon">🏥</div>
            <h3>No hay clínicas disponibles</h3>
            <p>Pronto agregaremos nuevas sedes.</p>
          </div>
        ) : (
          <div className="grid-2">
            {clinics.map((clinic) => (
              <article className="card card-hover clinic-card" key={clinic.id}>
                <div className="flex-between mb-2" style={{ alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                    {clinic.logoUrl && <img src={clinic.logoUrl} alt="" style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--border-light)' }} />}
                    <h2 style={{ fontSize: '1.35rem' }}>{clinic.name}</h2>
                  </div>
                </div>
                <div className="clinic-meta">
                  <span>📍 {clinic.address}</span>
                  <span>📞 {clinic.phone}</span>
                  <span>✉️ {clinic.email}</span>
                  <span>🕐 {scheduleSummary(clinic.schedule)}</span>
                </div>
                <p className="text-muted text-sm mb-2">{clinic.description}</p>
                <div className="clinic-services">
                  {(clinic.services || []).map((s) => {
                    const name = typeof s === 'string' ? s : s.name;
                    return <span className="tag" key={name}>{name}</span>;
                  })}
                </div>
                <div className="card-actions">
                  <Link to={`/clinicas/${clinic.id}`} className="btn btn-outline btn-sm">Ver detalle</Link>
                  <Link to={`/agendar/${clinic.id}`} className="btn btn-primary btn-sm">Agendar cita</Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
