import { Router } from 'express';
import { query } from '../db/pool.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { signAuthToken, setAuthCookie, clearAuthCookie } from '../utils/jwt.js';
import { requireAuth } from '../middleware/auth.js';
import { hashToken } from '../utils/tokens.js';
import { sendPasswordResetEmail } from '../utils/emailTokens.js';

export const authRouter = Router();

function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    clinicId: row.clinic_id,
    status: row.status,
  };
}

authRouter.post('/register', async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ ok: false, error: 'Nombre, correo y contraseña son obligatorios.' });
  if (String(password).length < 6) return res.status(400).json({ ok: false, error: 'La contraseña debe tener al menos 6 caracteres.' });

  const normalized = String(email).trim().toLowerCase();
  const exists = await query('SELECT id FROM users WHERE email = $1', [normalized]);
  if (exists.rowCount > 0) return res.status(409).json({ ok: false, error: 'Ya existe una cuenta con ese correo.' });

  const passwordHash = await hashPassword(String(password));
  const result = await query(
    `INSERT INTO users (name, email, password_hash, role, status)
     VALUES ($1, $2, $3, 'usuario', 'active')
     RETURNING id, name, email, role, clinic_id, status`,
    [String(name).trim(), normalized, passwordHash],
  );
  const user = result.rows[0];
  const token = signAuthToken(user);
  setAuthCookie(res, token);
  res.status(201).json({ ok: true, user: sanitizeUser(user) });
});

authRouter.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ ok: false, error: 'Correo y contraseña son obligatorios.' });
  const normalized = String(email).trim().toLowerCase();
  const result = await query('SELECT * FROM users WHERE email = $1', [normalized]);
  const user = result.rows[0];
  if (!user) return res.status(401).json({ ok: false, error: 'Correo o contraseña incorrectos.' });

  const valid = await verifyPassword(String(password), user.password_hash);
  if (!valid) return res.status(401).json({ ok: false, error: 'Correo o contraseña incorrectos.' });
  if (user.status === 'pending') return res.status(403).json({ ok: false, error: 'Tu cuenta está pendiente de confirmación. Revisa tu correo electrónico.' });
  if (user.status === 'disabled') return res.status(403).json({ ok: false, error: 'Tu cuenta está deshabilitada.' });

  const token = signAuthToken(user);
  setAuthCookie(res, token);
  res.json({ ok: true, user: sanitizeUser(user) });
});

authRouter.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const result = await query(
    'SELECT id, name, email, role, clinic_id, status FROM users WHERE id = $1',
    [req.auth.id],
  );
  const user = result.rows[0];
  if (!user || user.status === 'disabled') {
    clearAuthCookie(res);
    return res.status(401).json({ ok: false, error: 'Sesión inválida.' });
  }
  res.json({ ok: true, user: sanitizeUser(user) });
});

authRouter.post('/confirm-admin', async (req, res) => {
  const { token } = req.body || {};
  if (!token) return res.status(400).json({ ok: false, error: 'Token requerido.' });
  const tokenHash = hashToken(String(token));

  const found = await query(
    `SELECT et.*, u.email, u.status
     FROM email_tokens et
     JOIN users u ON u.id = et.user_id
     WHERE et.token_hash = $1 AND et.type = 'confirm_admin'`,
    [tokenHash],
  );
  const row = found.rows[0];
  if (!row) return res.status(400).json({ ok: false, error: 'El enlace de confirmación no es válido o ya fue utilizado.' });
  if (row.used_at) return res.status(400).json({ ok: false, error: 'Este enlace ya fue utilizado.' });
  if (new Date(row.expires_at) < new Date()) return res.status(400).json({ ok: false, error: 'El enlace de confirmación ha expirado.' });

  await query(`UPDATE users SET status = 'active', updated_at = NOW() WHERE id = $1`, [row.user_id]);
  await query(`UPDATE email_tokens SET used_at = NOW() WHERE id = $1`, [row.id]);
  res.json({ ok: true, email: row.email });
});

authRouter.post('/forgot-password', async (req, res) => {
  const { email } = req.body || {};
  if (!email) return res.status(400).json({ ok: false, error: 'Correo requerido.' });
  const normalized = String(email).trim().toLowerCase();
  const result = await query('SELECT id, name, email, status FROM users WHERE email = $1', [normalized]);
  const user = result.rows[0];
  // Respuesta genérica para no filtrar existencia
  if (!user || user.status === 'disabled') {
    return res.json({ ok: true, message: 'Si el correo existe, recibirás instrucciones para restablecer tu contraseña.' });
  }
  const mail = await sendPasswordResetEmail({ user });
  res.json({
    ok: true,
    message: 'Si el correo existe, recibirás instrucciones para restablecer tu contraseña.',
    devLink: mail.simulated ? mail.link : undefined,
  });
});

authRouter.post('/reset-password', async (req, res) => {
  const { token, password } = req.body || {};
  if (!token || !password) return res.status(400).json({ ok: false, error: 'Token y nueva contraseña son obligatorios.' });
  if (String(password).length < 6) return res.status(400).json({ ok: false, error: 'La contraseña debe tener al menos 6 caracteres.' });
  const tokenHash = hashToken(String(token));

  const found = await query(
    `SELECT et.*, u.id AS uid FROM email_tokens et
     JOIN users u ON u.id = et.user_id
     WHERE et.token_hash = $1 AND et.type = 'reset_password'`,
    [tokenHash],
  );
  const row = found.rows[0];
  if (!row) return res.status(400).json({ ok: false, error: 'El enlace no es válido o ya fue utilizado.' });
  if (row.used_at) return res.status(400).json({ ok: false, error: 'Este enlace ya fue utilizado.' });
  if (new Date(row.expires_at) < new Date()) return res.status(400).json({ ok: false, error: 'El enlace ha expirado.' });

  const passwordHash = await hashPassword(String(password));
  await query(`UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`, [passwordHash, row.user_id]);
  await query(`UPDATE email_tokens SET used_at = NOW() WHERE id = $1`, [row.id]);
  res.json({ ok: true, message: 'Contraseña actualizada correctamente. Ya puedes iniciar sesión.' });
});
