import pg from 'pg';
import { DATABASE_URL } from './env';

/** Refuses to touch any database whose name does not end with "-e2e". */
export function assertE2eDatabase(url = DATABASE_URL): string {
  if (!url) throw new Error('DATABASE_URL is not set (copy .env.e2e.example to .env.e2e)');
  const name = new URL(url).pathname.replace(/^\//, '');
  if (!name.endsWith('-e2e')) {
    throw new Error(`Refusing to run: database "${name}" is not a dedicated e2e database (name must end with "-e2e")`);
  }
  return url;
}

let pool: pg.Pool | undefined;
export function getPool(): pg.Pool {
  pool ??= new pg.Pool({ connectionString: assertE2eDatabase(), max: 3 });
  return pool;
}

export async function closePool() {
  await pool?.end();
  pool = undefined;
}

/** Removes all rows from the e2e database (guarded). */
export async function truncateAll() {
  await getPool().query('TRUNCATE chat_logs, product_embeddings, products RESTART IDENTITY CASCADE');
}
