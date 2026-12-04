import { Link, useParams } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { scheduleSummary } from '../utils/schedule';

export default function ClinicDetail() {
  const { id } = useParams();
  const { clinics } = useData();
  const clinic = clinics.find((c) => c.id === id);

  if (!clinic) {
    return (
      <div className="page">
        <div className="container">
          <div className="empty-state card">
            <div className="empty-icon">🔍</div>
            <h3>Clínica no encontrada</h3>
            <p>La clínica que buscas no existe o fue eliminada.</p>
            <Link to="/clinicas" className="btn btn-primary mt-2">Ver clínicas</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container">
        <div className="page-header">
          <p className="text-sm text-muted mb-2">
            <Link to="/clinicas">Clínicas</Link> / {clinic.name}
          </p>
          <h1>{clinic.name}</h1>
          <p>{clinic.description}</p>
        </div>

        <div className="detail-grid">
          <div className="card detail-info">
            <div className="card-header">
              <h2>Información de la clínica</h2>
            </div>
            <dl>
              <div>
                <dt>Dirección</dt>
                <dd>{clinic.address}</dd>
              </div>
              <div>
                <dt>Teléfono</dt>
                <dd>{clinic.phone}</dd>
              </div>
              <div>
                <dt>Correo</dt>
                <dd>{clinic.email}</dd>
              </div>
              <div>
                <dt>Horario</dt>
                <dd>{scheduleSummary(clinic.schedule)}</dd>
              </div>
            </dl>
            <div className="mt-3">
              <Link to={`/agendar/${clinic.id}`} className="btn btn-primary">
                Agendar cita en esta clínica
              </Link>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2>Servicios</h2>
            </div>
            <ul className="service-list">
              {clinic.services.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
