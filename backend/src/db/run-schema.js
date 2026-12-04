import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from './pool.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  const schemaPath = path.resolve(__dirname, '../../sql/schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  console.log('[db] Applying schema...');
  await pool.query(sql);
  console.log('[db] Schema applied successfully.');
  await pool.end();
}

main().catch((err) => {
  console.error('[db] Schema error:', err);
  process.exit(1);
});
