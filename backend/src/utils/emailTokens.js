import { query } from '../db/pool.js';
import { generateRawToken, hashToken } from './tokens.js';
import { sendEmail } from './email.js';
import { config } from '../config.js';

export async function createEmailToken({ userId, type, expiresHours = 24 }) {
  const raw = generateRawToken();
  const tokenHash = hashToken(raw);
  const expiresAt = new Date(Date.now() + expiresHours * 60 * 60 * 1000);

  // invalidar tokens previos del mismo tipo
  await query(
    `UPDATE email_tokens SET used_at = NOW() WHERE user_id = $1 AND type = $2 AND used_at IS NULL`,
    [userId, type],
  );

  await query(
    `INSERT INTO email_tokens (user_id, type, token_hash, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [userId, type, tokenHash, expiresAt],
  );

  return { raw, expiresAt };
}

export async function sendAdminConfirmationEmail({ user, clinicName }) {
  const { raw } = await createEmailToken({ userId: user.id, type: 'confirm_admin', expiresHours: 24 });
  const link = `${config.appUrl}/confirmar/${raw}`;
  const subject = `Confirma tu cuenta de administrador - ${clinicName || 'DentalCare'}`;
  const text = `Hola ${user.name},\n\nHas sido registrado como administrador${clinicName ? ` de la clínica "${clinicName}"` : ''} en DentalCare.\n\nConfirma tu cuenta en el siguiente enlace (válido por 24 horas, un solo uso):\n${link}\n\nSi no esperabas este correo, puedes ignorarlo.`;
  const html = `<p>Hola <strong>${user.name}</strong>,</p><p>Has sido registrado como administrador${clinicName ? ` de la clínica <strong>${clinicName}</strong>` : ''} en DentalCare.</p><p><a href="${link}">Confirmar cuenta</a></p><p>Este enlace vence en 24 horas y es de un solo uso.</p>`;
  const result = await sendEmail({ to: user.email, subject, html, text, devLink: link });
  return { ...result, link };
}

export async function sendPasswordResetEmail({ user }) {
  const { raw } = await createEmailToken({ userId: user.id, type: 'reset_password', expiresHours: 24 });
  const link = `${config.appUrl}/restablecer-contrasena/${raw}`;
  const subject = 'Recuperación de contraseña - DentalCare';
  const text = `Hola ${user.name},\n\nSolicitaste restablecer tu contraseña.\n\nUsa este enlace (válido por 24 horas, un solo uso):\n${link}\n\nSi no solicitaste esto, ignora este correo.`;
  const html = `<p>Hola <strong>${user.name}</strong>,</p><p>Solicitaste restablecer tu contraseña.</p><p><a href="${link}">Restablecer contraseña</a></p><p>Este enlace vence en 24 horas y es de un solo uso.</p>`;
  const result = await sendEmail({ to: user.email, subject, html, text, devLink: link });
  return { ...result, link };
}
