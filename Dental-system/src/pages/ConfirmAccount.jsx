import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ConfirmAccount() {
  const { token } = useParams();
  const { confirmAccount } = useAuth();
  const [result, setResult] = useState({ status: 'loading', message: '' });
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;
    (async () => {
      const res = await confirmAccount(token);
      if (res.ok) {
        setResult({ status: 'success', message: `La cuenta ${res.email} fue confirmada correctamente. Ya puedes iniciar sesión.` });
      } else {
        setResult({ status: 'error', message: res.error });
      }
    })();
  }, [token, confirmAccount]);

  return (
    <div className="auth-page">
      <div className="card auth-card" style={{ textAlign: 'center' }}>
        <h1>Confirmación de cuenta</h1>
        {result.status === 'loading' && <p>Verificando enlace...</p>}
        {result.status === 'success' && (
          <>
            <div className="alert alert-success">{result.message}</div>
            <Link to="/login" className="btn btn-primary">Ir a iniciar sesión</Link>
          </>
        )}
        {result.status === 'error' && (
          <>
            <div className="alert alert-error">{result.message}</div>
            <Link to="/" className="btn btn-outline">Volver al inicio</Link>
          </>
        )}
      </div>
    </div>
  );
}
