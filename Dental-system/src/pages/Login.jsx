import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login, currentUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || null;

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');

  // Si ya hay sesión, redirigir.
  useEffect(() => {
    if (!currentUser) return;
    const dest =
      from ||
      (currentUser.role === 'super_admin'
        ? '/panel/super'
        : currentUser.role === 'admin'
          ? '/panel/admin'
          : '/panel/mis-citas');
    navigate(dest, { replace: true });
  }, [currentUser, from, navigate]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    const res = login(form.email, form.password);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    const roleDest =
      res.user.role === 'super_admin'
        ? '/panel/super'
        : res.user.role === 'admin'
          ? '/panel/admin'
          : '/panel/mis-citas';
    navigate(from || roleDest, { replace: true });
  };

  return (
    <div className="auth-page">
      <div className="card auth-card">
        <h1>Iniciar sesión</h1>
        <p>Accede para agendar y gestionar tus citas.</p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Correo electrónico</label>
            <input
              id="email"
              className="form-control"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="tu@correo.com"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              className="form-control"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Tu contraseña"
              required
            />
          </div>
          <button type="submit" className="btn btn-primary btn-block">Entrar</button>
        </form>

        <div className="auth-footer">
          ¿No tienes cuenta? <Link to="/registro" state={location.state}>Regístrate</Link>
        </div>

        <div className="demo-creds">
          <h4>Credenciales de prueba</h4>
          <ul>
            <li><strong>Super Admin:</strong> <code>super@dentalcare.com</code> / <code>super123</code></li>
            <li><strong>Admin Clínica:</strong> <code>admin.centro@dentalcare.com</code> / <code>admin123</code></li>
            <li><strong>Usuario:</strong> <code>maria@email.com</code> / <code>user123</code></li>
          </ul>
        </div>
      </div>
    </div>
  );
}
