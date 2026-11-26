import dotenv from 'dotenv';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(here, '../.env.e2e'), quiet: true });

export const BACKEND_PORT = Number(process.env.BACKEND_PORT ?? 3100);
export const FRONTEND_PORT = Number(process.env.FRONTEND_PORT ?? 5174);
export const STUB_PORT = Number(process.env.STUB_PORT ?? 3199);
export const API_URL = `http://localhost:${BACKEND_PORT}`;
export const APP_URL = `http://localhost:${FRONTEND_PORT}`;
export const STUB_URL = `http://localhost:${STUB_PORT}`;
export const DATABASE_URL = process.env.DATABASE_URL;
