import { closePool, truncateAll } from './dbGuard';

export default async function globalTeardown() {
  await truncateAll();
  await closePool();
}
