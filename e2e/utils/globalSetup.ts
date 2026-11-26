import { closePool, truncateAll } from './dbGuard';

export default async function globalSetup() {
  await truncateAll();
  await closePool();
}
