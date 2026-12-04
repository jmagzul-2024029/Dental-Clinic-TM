import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register, currentUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/panel/mis-citas';

  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    if (currentUser) navigate(from, { replace: true });
  }, [currentUser, from, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (form.password !== form.confirm) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    const res = await register({ name: form.name, email: form.email, password: form.password });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    navigate(from, { replace: true });
  };

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div className="auth-page">
      <div className="card auth-card">
        <h1>Crear cuenta</h1>
        <p>Regístrate para agendar citas en nuestras clínicas.</p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Nombre completo</label>
            <input id="name" className="form-control" value={form.name} onChange={set('name')} required placeholder="Tu nombre" />
          </div>
          <div className="form-group">
            <label htmlFor="email">Correo electrónico</label>
            <input id="email" className="form-control" type="email" value={form.email} onChange={set('email')} required placeholder="tu@correo.com" />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="password">Contraseña</label>
              <input id="password" className="form-control" type="password" value={form.password} onChange={set('password')} required placeholder="Mínimo 6 caracteres" />
            </div>
            <div className="form-group">
              <label htmlFor="confirm">Confirmar contraseña</label>
              <input id="confirm" className="form-control" type="password" value={form.confirm} onChange={set('confirm')} required placeholder="Repite la contraseña" />
            </div>
          </div>
          <button type="submit" className="btn btn-primary btn-block">Registrarme</button>
        </form>

        <div className="auth-footer">
          ¿Ya tienes cuenta? <Link to="/login" state={location.state}>Inicia sesión</Link>
        </div>
      </div>
    </div>
  );
}
