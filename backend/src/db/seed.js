import { pool } from './pool.js';
import { config } from '../config.js';
import { hashPassword } from '../utils/password.js';

async function main() {
  const email = config.superAdminEmail.toLowerCase();
  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rowCount > 0) {
    console.log('[seed] Super admin ya existe:', email);
    await pool.end();
    return;
  }
  const passwordHash = await hashPassword(config.superAdminPassword);
  await pool.query(
    `INSERT INTO users (name, email, password_hash, role, status)
     VALUES ($1, $2, $3, 'super_admin', 'active')`,
    [config.superAdminName, email, passwordHash],
  );
  console.log('[seed] Super admin creado:', email);
  console.log('[seed] Contraseña inicial:', config.superAdminPassword);
  await pool.end();
}

main().catch((err) => {
  console.error('[seed] Error:', err);
  process.exit(1);
});
