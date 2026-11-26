import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

import { DATABASE_URL } from './env';
import logger from './logger';
import * as schema from '../models/index';

const __dirname = dirname(fileURLToPath(import.meta.url));

const pool = new Pool({
  connectionString: DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  logger.error(err, 'Unexpected database pool error');
});

export const db = drizzle(pool, { schema });

// Export pool for health checks / graceful shutdown
export { pool };

// Run migrations on startup to ensure all tables exist
export const initializeDatabase = async () => {
  try {
    // product_embeddings uses a pgvector column + HNSW index; drizzle does not create the extension.
    await pool.query('CREATE EXTENSION IF NOT EXISTS vector');

    logger.info('Running database migrations...');
    await migrate(db, { migrationsFolder: resolve(__dirname, '../../drizzle') });
    logger.info('Database migrations applied successfully');
    return true;
  } catch (err: any) {
    // 42P07 = relation already exists: table was created outside drizzle's migration history
    if (err?.cause?.code === '42P07') {
      logger.error(
        { table: err?.query?.match(/CREATE TABLE "(\w+)"/)?.[1] },
        'Migration failed: table already exists but is not recorded in drizzle.__drizzle_migrations. ' +
        'Rename/drop that table (or baseline the migration) and restart. Do not mix `drizzle-kit push` with migrations.'
      );
    } else {
      logger.error(err, 'Database migration failed');
    }
    return false;
  }
};
