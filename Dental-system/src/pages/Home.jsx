import { Link } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';

const services = [
  { icon: '🦷', title: 'Limpieza dental', desc: 'Prevención y mantenimiento para una sonrisa sana.' },
  { icon: '😁', title: 'Ortodoncia', desc: 'Corrección de alineación dental con tratamientos modernos.' },
  { icon: '✨', title: 'Blanqueamiento', desc: 'Recupera el brillo natural de tus dientes.' },
  { icon: '🔧', title: 'Implantes', desc: 'Soluciones duraderas para recuperar piezas dentales.' },
];

export default function Home() {
  const { clinics } = useData();
  const { currentUser } = useAuth();

  return (
    <>
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">Sistema de gestión dental</span>
            <h1>Tu sonrisa, <span>nuestra prioridad</span></h1>
            <p>
              Gestiona citas, clínicas y atención dental en un solo lugar. Encuentra la
              clínica ideal y agenda tu cita de forma rápida y segura.
            </p>
            <div className="hero-actions">
              <Link to="/clinicas" className="btn btn-primary">Ver clínicas</Link>
              {currentUser ? (
                <Link to="/agendar" className="btn btn-outline">Agendar cita</Link>
              ) : (
                <Link to="/registro" className="btn btn-outline">Crear cuenta</Link>
              )}
            </div>
            <div className="hero-stats">
              <div className="hero-stat">
                <strong>{clinics.length}+</strong>
                <span>Clínicas</span>
              </div>
              <div className="hero-stat">
                <strong>10+</strong>
                <span>Servicios</span>
              </div>
              <div className="hero-stat">
                <strong>24/7</strong>
                <span>Agenda en línea</span>
              </div>
            </div>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="hero-visual-card">
              <div className="icon teal">📅</div>
              <div>
                <h3>Agenda en línea</h3>
                <p>Reserva tu cita en minutos desde cualquier lugar.</p>
              </div>
            </div>
            <div className="hero-visual-card">
              <div className="icon blue">🏥</div>
              <div>
                <h3>Múltiples clínicas</h3>
                <p>Red de clínicas con atención especializada.</p>
              </div>
            </div>
            <div className="hero-visual-card">
              <div className="icon green">🛡️</div>
              <div>
                <h3>Atención confiable</h3>
                <p>Profesionales calificados para tu cuidado dental.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <h2>Nuestros servicios</h2>
            <p>Ofrecemos tratamientos integrales con enfoque preventivo y estético para toda la familia.</p>
          </div>
          <div className="grid-4">
            {services.map((s) => (
              <div className="card card-hover service-card" key={s.title}>
                <div className="service-icon">{s.icon}</div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head">
            <h2>Clínicas disponibles</h2>
            <p>Conoce nuestras sedes y encuentra la más cercana para ti.</p>
          </div>
          <div className="grid-2">
            {clinics.slice(0, 2).map((clinic) => (
              <div className="card card-hover clinic-card" key={clinic.id}>
                <h3>{clinic.name}</h3>
                <div className="clinic-meta">
                  <span>📍 {clinic.address}</span>
                  <span>📞 {clinic.phone}</span>
                </div>
                <p className="text-muted text-sm">{clinic.description}</p>
                <div className="card-actions mt-2">
                  <Link to={`/clinicas/${clinic.id}`} className="btn btn-outline btn-sm">Ver detalle</Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="cta-banner">
            <h2>¿Listo para cuidar tu sonrisa?</h2>
            <p>Regístrate y agenda tu cita en la clínica de tu preferencia.</p>
            <div className="hero-actions" style={{ justifyContent: 'center' }}>
              <Link to={currentUser ? '/agendar' : '/registro'} className="btn btn-primary">
                {currentUser ? 'Agendar cita' : 'Comenzar ahora'}
              </Link>
              <Link to="/clinicas" className="btn btn-outline">Explorar clínicas</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
