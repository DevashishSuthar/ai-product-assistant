import { test, expect } from '../../fixtures';

test.describe('Health & routing', () => {
  test('GET /health reports ok with database connected', async ({ api }) => {
    const res = await api.get('/health');
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('ok');
    expect(body).toHaveProperty('database');
  });

  test('unknown route returns 404 JSON', async ({ api }) => {
    const res = await api.get('/api/does-not-exist');
    expect(res.status()).toBe(404);
    expect(await res.json()).toEqual({ error: 'Route not found' });
  });
});
