import { test, expect, request } from '../../fixtures';
import { API_URL, BACKEND_PORT, APP_URL } from '../../utils/env';

test.describe('Rate limiting (dedicated backend, limit = 5/min)', () => {
  test('exceeding the API limit returns 429 with JSON error and RateLimit headers', async () => {
    const ctx = await request.newContext({ baseURL: `http://localhost:${BACKEND_PORT + 1}` });
    const statuses: number[] = [];
    let limited;
    for (let i = 0; i < 8; i++) {
      const r = await ctx.get('/api/products');
      statuses.push(r.status());
      if (r.status() === 429) limited = r;
    }
    expect(statuses.slice(0, 5)).toEqual([200, 200, 200, 200, 200]);
    expect(limited, `statuses: ${statuses}`).toBeDefined();
    expect(await limited!.json()).toEqual({ error: 'Too many requests, please slow down' });
    expect(limited!.headers()['ratelimit'] ?? limited!.headers()['ratelimit-policy']).toBeTruthy();
    await ctx.dispose();
  });
});

test.describe('Transport & headers', () => {
  test('CORS: allowed origin is echoed, foreign origin is not', async ({ api }) => {
    const ok = await api.get('/api/products', { headers: { origin: APP_URL } });
    expect(ok.headers()['access-control-allow-origin']).toBe(APP_URL);
    const bad = await api.get('/api/products', { headers: { origin: 'http://evil.example' } });
    expect(bad.headers()['access-control-allow-origin']).toBeUndefined();
  });

  test('X-Powered-By is not disclosed', async ({ api }) => {
    expect((await api.get('/health')).headers()['x-powered-by']).toBeUndefined();
  });

  test('unsupported methods on collection routes → 404', async ({ api }) => {
    expect((await api.patch('/api/products')).status()).toBe(404);
  });

  test('server stays healthy after a burst of invalid requests', async ({ api }) => {
    await Promise.all(Array.from({ length: 20 }, () => api.post('/api/products', { data: { bad: true } })));
    expect((await api.get('/health')).status()).toBe(200);
  });
});

test.describe('Known gap: no authentication on admin / mutating endpoints', () => {
  // The app has no auth. These tests assert the SECURE behaviour and are expected to fail
  // (test.fail) until authentication is implemented. When it is, Playwright flags them as
  // "unexpected pass" so the annotation gets removed.
  const noAuth = { baseURL: API_URL, extraHTTPHeaders: {} };
  test.use(noAuth);

  test.fail('GET /api/admin/stats without credentials → 401/403', async ({ api }) => {
    expect([401, 403]).toContain((await api.get('/api/admin/stats')).status());
  });

  test.fail('GET /api/admin/embeddings without credentials → 401/403', async ({ api }) => {
    expect([401, 403]).toContain((await api.get('/api/admin/embeddings')).status());
  });

  test.fail('POST /api/admin/embeddings/reindex without credentials → 401/403', async ({ api }) => {
    expect([401, 403]).toContain((await api.post('/api/admin/embeddings/reindex')).status());
  });

  test.fail('POST /api/products without credentials → 401/403', async ({ api }) => {
    const res = await api.post('/api/products', { data: { name: 'X', description: 'x', category: 'x', price: 1 } });
    expect([401, 403]).toContain(res.status());
  });

  test.fail('DELETE /api/products/:id without credentials → 401/403', async ({ api, products }) => {
    const p = await products.create();
    expect([401, 403]).toContain((await api.delete(`/api/products/${p.id}`)).status());
  });

  test.fail('GET /api/chat-logs (user conversations) without credentials → 401/403', async ({ api }) => {
    expect([401, 403]).toContain((await api.get('/api/chat-logs')).status());
  });

  test.fail('invalid / expired bearer token is rejected', async ({ api }) => {
    const res = await api.get('/api/admin/stats', { headers: { authorization: 'Bearer expired.invalid.token' } });
    expect([401, 403]).toContain(res.status());
  });
});
