import nodemailer from 'nodemailer';

let transporter = null;

function getSmtpConfig() {
  const fromEmail = process.env.EMAIL_FROM || 'no-reply@example.com';
  const fromName = process.env.EMAIL_FROM_NAME || '';
  const from = fromName ? `${fromName} <${fromEmail}>` : fromEmail;
  return {
    provider: (process.env.EMAIL_PROVIDER || 'nodemailer').toLowerCase(),
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from,
  };
}

function isConfigured(smtp) {
  const providerOk = smtp.provider === 'nodemailer' || smtp.provider === 'smtp';
  return providerOk && Boolean(smtp.user) && Boolean(smtp.pass);
}

function getTransporter() {
  if (transporter) return transporter;
  const smtp = getSmtpConfig();
  transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.port === 465,
    auth: smtp.user && smtp.pass ? { user: smtp.user, pass: smtp.pass } : undefined,
  });
  return transporter;
}

function logDevEmail({ to, subject, text, devLink, reason }) {
  console.log('\n========== EMAIL (LOG RESPALDO) ==========');
  if (reason) console.log('Reason:', reason);
  console.log('To:', to);
  console.log('Subject:', subject);
  console.log('Text:', text);
  if (devLink) console.log('Link:', devLink);
  console.log('==========================================\n');
}

export async function verifyEmailTransport() {
  const smtp = getSmtpConfig();
  if (!isConfigured(smtp)) {
    console.warn('[email] SMTP no configurado. Se usará log en consola como respaldo.');
    console.warn(`[email] EMAIL_PROVIDER=${smtp.provider} SMTP_USER=${smtp.user ? '***' : '(vacío)'} SMTP_PASS=${smtp.pass ? '***' : '(vacío)'}`);
    return { ok: false, reason: 'SMTP no configurado' };
  }
  try {
    await getTransporter().verify();
    console.log('[email] SMTP listo');
    return { ok: true };
  } catch (err) {
    console.error('[email] Error verificando SMTP:', err);
    return { ok: false, error: err };
  }
}

export async function sendEmail({ to, subject, html, text, devLink }) {
  const smtp = getSmtpConfig();

  if (isConfigured(smtp)) {
    try {
      const info = await getTransporter().sendMail({
        from: smtp.from,
        to,
        subject,
        text,
        html,
      });
      console.log(`[email] Enviado a ${to}: ${subject} (${info.messageId || 'ok'})`);
      return { ok: true, simulated: false, messageId: info.messageId };
    } catch (err) {
      console.error('[email] Error enviando correo:', err);
      logDevEmail({ to, subject, text, devLink, reason: `Fallo SMTP: ${err.message}` });
      return { ok: true, simulated: true, devLink, error: err.message };
    }
  }

  logDevEmail({ to, subject, text, devLink, reason: 'SMTP no configurado' });
  return { ok: true, simulated: true, devLink };
}