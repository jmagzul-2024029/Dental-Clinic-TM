import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);
  const hadUserRef = useRef(false);
  const initialLoadDoneRef = useRef(false);

  useEffect(() => { hadUserRef.current = Boolean(currentUser); }, [currentUser]);

  useEffect(() => {
    let mounted = true;
    api('/auth/me')
      .then((data) => { if (mounted) setCurrentUser(data.user); })
      .catch(() => { if (mounted) setCurrentUser(null); })
      .finally(() => { if (mounted) { initialLoadDoneRef.current = true; setLoading(false); } });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    const onUnauthorized = () => {
      if (initialLoadDoneRef.current && hadUserRef.current) setSessionExpired(true);
      setCurrentUser(null);
    };
    window.addEventListener('auth:unauthorized', onUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', onUnauthorized);
  }, []);

  const login = async (email, password) => {
    try {
      const data = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      setCurrentUser(data.user);
      setSessionExpired(false);
      return { ok: true, user: data.user };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const register = async ({ name, email, password }) => {
    try {
      const data = await api('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) });
      setCurrentUser(data.user);
      return { ok: true, user: data.user };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const logout = async () => {
    try { await api('/auth/logout', { method: 'POST' }); } catch {}
    setCurrentUser(null);
  };

  const confirmAccount = async (token) => {
    try {
      const data = await api('/auth/confirm-admin', { method: 'POST', body: JSON.stringify({ token }) });
      return { ok: true, email: data.email };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const forgotPassword = async (email) => {
    try {
      const data = await api('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
      return { ok: true, message: data.message, devLink: data.devLink };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const resetPassword = async (token, password) => {
    try {
      const data = await api('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) });
      return { ok: true, message: data.message };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const value = useMemo(
    () => ({ currentUser, loading, sessionExpired, setSessionExpired, login, register, logout, confirmAccount, forgotPassword, resetPassword, setCurrentUser }),
    [currentUser, loading, sessionExpired],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
