import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { seedUsers } from '../data/seed';
import { load, save, uid } from '../utils/storage';

const AuthContext = createContext(null);
const USERS_KEY = 'dc_users';
const SESSION_KEY = 'dc_session';

export function AuthProvider({ children }) {
  const [users, setUsers] = useState(() => load(USERS_KEY, seedUsers));
  const [currentUser, setCurrentUser] = useState(() => {
    const sessionId = load(SESSION_KEY, null);
    const all = load(USERS_KEY, seedUsers);
    return all.find((u) => u.id === sessionId) || null;
  });

  useEffect(() => {
    save(USERS_KEY, users);
  }, [users]);

  useEffect(() => {
    save(SESSION_KEY, currentUser?.id || null);
  }, [currentUser]);

  const login = (email, password) => {
    const normalized = email.trim().toLowerCase();
    const user = users.find(
      (u) => u.email.toLowerCase() === normalized && u.password === password,
    );
    if (!user) return { ok: false, error: 'Correo o contraseña incorrectos.' };
    if (user.status === 'pending') {
      return {
        ok: false,
        error: 'Tu cuenta está pendiente de confirmación. Revisa tu correo electrónico para activarla.',
      };
    }
    setCurrentUser(user);
    return { ok: true, user };
  };

  const register = ({ name, email, password }) => {
    const normalized = email.trim().toLowerCase();
    if (users.some((u) => u.email.toLowerCase() === normalized)) {
      return { ok: false, error: 'Ya existe una cuenta con ese correo.' };
    }
    const newUser = {
      id: uid('user'),
      name: name.trim(),
      email: normalized,
      password,
      role: 'usuario',
      clinicId: null,
      status: 'active',
    };
    setUsers((prev) => [...prev, newUser]);
    setCurrentUser(newUser);
    return { ok: true, user: newUser };
  };

  const logout = () => setCurrentUser(null);

  const updateUsers = (updater) => {
    setUsers((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      // Mantener sesión sincronizada si el usuario actual fue modificado.
      setCurrentUser((curr) => (curr ? next.find((u) => u.id === curr.id) || null : null));
      return next;
    });
  };

  const confirmAccount = (token) => {
    const target = users.find((u) => u.confirmationToken === token);
    if (!target) {
      // Si ya está activo y sin token, pudo ser confirmado antes (StrictMode/doble render)
      const already = users.find((u) => u.confirmedWithToken === token);
      if (already) return { ok: true, email: already.email, already: true };
      return { ok: false, error: 'El enlace de confirmación no es válido o ya fue utilizado.' };
    }
    updateUsers((prev) =>
      prev.map((u) =>
        u.confirmationToken === token
          ? { ...u, status: 'active', confirmationToken: null, confirmedWithToken: token, confirmedAt: new Date().toISOString() }
          : u,
      ),
    );
    return { ok: true, email: target.email };
  };

  const value = useMemo(
    () => ({ currentUser, users, login, register, logout, updateUsers, confirmAccount }),
    [currentUser, users],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
