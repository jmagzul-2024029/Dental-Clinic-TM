import 'dotenv/config';
import { app } from './app.js';
import { config } from './config.js';
import { pool } from './db/pool.js';
import { verifyEmailTransport } from './utils/email.js';

async function start() {
  try {
    await pool.query('SELECT 1');
    console.log('[db] Connected');
  } catch (err) {
    console.error('[db] Connection failed:', err.message);
    console.error('[db] Check DATABASE_URL in .env');
  }

  await verifyEmailTransport();

  app.listen(config.port, () => {
    console.log(`[api] Listening on http://localhost:${config.port}`);
  });
}

start();
