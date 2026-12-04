import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="footer-brand">
              <span aria-hidden="true">+</span> DentalCare
            </div>
            <p>
              Sistema de gestión para clínicas dentales. Cuidamos tu sonrisa con
              profesionales calificados y tecnología moderna.
            </p>
          </div>
          <div>
            <h4>Navegación</h4>
            <ul>
              <li><Link to="/">Inicio</Link></li>
              <li><Link to="/clinicas">Clínicas</Link></li>
              <li><Link to="/login">Iniciar sesión</Link></li>
              <li><Link to="/registro">Registrarse</Link></li>
            </ul>
          </div>
          <div>
            <h4>Contacto</h4>
            <ul>
              <li>info@dentalcare.com</li>
              <li>+502 2234-5678</li>
              <li>Ciudad de Guatemala</li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          © {new Date().getFullYear()} DentalCare. Sistema de gestión dental. Todos los derechos reservados.
        </div>
      </div>
    </footer>
  );
}
