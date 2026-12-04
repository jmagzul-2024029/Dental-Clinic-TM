import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ResetPassword() {
  const { token } = useParams();
  const { resetPassword } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setMsg('');
    if (password.length < 6) { setError('La contraseña debe tener al menos 6 caracteres.'); return; }
    if (password !== confirm) { setError('Las contraseñas no coinciden.'); return; }
    setLoading(true);
    const res = await resetPassword(token, password);
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setMsg(res.message);
  };

  return (
    <div className="auth-page">
      <div className="card auth-card">
        <h1>Restablecer contraseña</h1>
        <p>Ingresa tu nueva contraseña.</p>
        {error && <div className="alert alert-error">{error}</div>}
        {msg && <div className="alert alert-success">{msg} <Link to="/login">Iniciar sesión</Link></div>}
        {!msg && (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Nueva contraseña</label>
              <input className="form-control" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Confirmar contraseña</label>
              <input className="form-control" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
            </div>
            <button className="btn btn-primary btn-block" disabled={loading}>{loading ? 'Guardando...' : 'Actualizar contraseña'}</button>
          </form>
        )}
      </div>
    </div>
  );
}
