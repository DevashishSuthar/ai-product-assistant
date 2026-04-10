import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

import { NODE_ENV, DATABASE_URL } from './env';
import * as schema from '../models/index';

const __dirname = dirname(fileURLToPath(import.meta.url));
console.log('📦 Initializing database connection...');
// Create a connection pool
const pool = new Pool({
  connectionString: DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

// Connection event handlers
pool.on('connect', () => {
  console.log('✅ Database client connected');
});

pool.on('error', (err) => {
  console.error('❌ Unexpected database pool error:', err);
});

pool.on('acquire', () => {
  if (NODE_ENV === 'development') {
    console.log('📊 Database client acquired from pool');
  }
});

pool.on('remove', () => {
  if (NODE_ENV === 'development') {
    console.log('🔌 Database client removed from pool');
  }
});

// Create drizzle instance
export const db = drizzle(pool, { schema });

// Export pool for graceful shutdown
export { pool };

// Run migrations on startup to ensure all tables exist
export const initializeDatabase = async () => {
  try {
    console.log('🔄 Running database migrations...');
    await migrate(db, { migrationsFolder: resolve(__dirname, '../../drizzle') });
    console.log('✅ Database migrations applied successfully');
    return true;
  } catch (err) {
    console.error('❌ Database migration failed:', err);
    return false;
  }
};