import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ForgotPassword() {
  const { forgotPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [devLink, setDevLink] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setMsg(''); setDevLink('');
    setLoading(true);
    const res = await forgotPassword(email);
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setMsg(res.message);
    if (res.devLink) setDevLink(res.devLink);
  };

  return (
    <div className="auth-page">
      <div className="card auth-card">
        <h1>Recuperar contraseña</h1>
        <p>Ingresa tu correo y te enviaremos un enlace para restablecer tu contraseña.</p>
        {error && <div className="alert alert-error">{error}</div>}
        {msg && <div className="alert alert-success">{msg}</div>}
        {devLink && (
          <div className="alert alert-info text-sm">
            <strong>Entorno dev:</strong> <a href={devLink}>Abrir enlace de recuperación</a>
            <div style={{ wordBreak: 'break-all' }}>{devLink}</div>
          </div>
        )}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Correo electrónico</label>
            <input id="email" className="form-control" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <button className="btn btn-primary btn-block" disabled={loading}>{loading ? 'Enviando...' : 'Enviar enlace'}</button>
        </form>
        <div className="auth-footer"><Link to="/login">Volver a iniciar sesión</Link></div>
      </div>
    </div>
  );
}
