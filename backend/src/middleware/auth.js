import { verifyAuthToken, getAuthCookieName } from '../utils/jwt.js';

export function requireAuth(req, res, next) {
  const token = req.cookies?.[getAuthCookieName()];
  if (!token) return res.status(401).json({ ok: false, error: 'No autenticado.' });
  try {
    const payload = verifyAuthToken(token);
    req.auth = {
      id: payload.sub,
      role: payload.role,
      clinicId: payload.clinicId || null,
      email: payload.email,
    };
    return next();
  } catch {
    return res.status(401).json({ ok: false, error: 'Sesión inválida o expirada.' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.auth) return res.status(401).json({ ok: false, error: 'No autenticado.' });
    if (!roles.includes(req.auth.role)) {
      return res.status(403).json({ ok: false, error: 'No tienes permisos para esta acción.' });
    }
    return next();
  };
}

// Asegura que un admin solo acceda a su clínica (clinic_id del token)
export function requireClinicScope(req, res, next) {
  if (!req.auth) return res.status(401).json({ ok: false, error: 'No autenticado.' });
  if (req.auth.role === 'super_admin') return next();
  if (req.auth.role === 'admin') {
    if (!req.auth.clinicId) return res.status(403).json({ ok: false, error: 'Admin sin clínica asignada.' });
    req.clinicScopeId = req.auth.clinicId;
    return next();
  }
  return res.status(403).json({ ok: false, error: 'No autorizado.' });
}
