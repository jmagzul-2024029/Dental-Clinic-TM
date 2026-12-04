import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const close = () => setOpen(false);
  const handleLogout = () => {
    logout();
    close();
    navigate('/');
  };

  const panelPath =
    currentUser?.role === 'super_admin'
      ? '/panel/super'
      : currentUser?.role === 'admin'
        ? '/panel/admin'
        : '/panel/mis-citas';

  return (
    <header className={`navbar ${open ? 'open' : ''}`}>
      <div className="navbar-inner">
        <Link to="/" className="brand" onClick={close}>
          <span className="brand-icon" aria-hidden="true">+</span>
          <span>DentalCare</span>
        </Link>

        <button className="menu-toggle" onClick={() => setOpen((v) => !v)} aria-label="Menú">
          {open ? '✕' : '☰'}
        </button>

        <nav className="nav-links" aria-label="Principal">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={close}>
            Inicio
          </NavLink>
          <NavLink to="/clinicas" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={close}>
            Clínicas
          </NavLink>
          {currentUser && (
            <NavLink to={panelPath} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={close}>
              {currentUser.role === 'usuario' ? 'Mis citas' : 'Panel'}
            </NavLink>
          )}
        </nav>

        <div className="nav-actions">
          {currentUser ? (
            <>
              <span className="nav-user">
                Hola, <strong>{currentUser.name.split(' ')[0]}</strong>
              </span>
              <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
                Cerrar sesión
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm" onClick={close}>
                Iniciar sesión
              </Link>
              <Link to="/registro" className="btn btn-primary btn-sm" onClick={close}>
                Registrarse
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
