import { test, expect } from '../../fixtures';

test.describe('Admin stats & embeddings API', () => {
  test('empty catalog → zeros and status "down"', async ({ api }) => {
    const res = await api.get('/api/admin/stats');
    expect(res.status()).toBe(200);
    expect(await res.json()).toMatchObject({ totalProducts: 0, indexedProducts: 0, pendingProducts: 0, failedProducts: 0, status: 'down' });
  });

  test('all indexed → 100% and "healthy"', async ({ api, products }) => {
    await products.create();
    await products.create();
    expect(await (await api.get('/api/admin/stats')).json()).toMatchObject({ totalProducts: 2, indexedProducts: 2, indexedPercent: 100, status: 'healthy' });
  });

  test('failed embeddings are counted and drive status down; counts sum to total', async ({ api, products, stub }) => {
    await products.create();
    await stub.set({ embed: 'fail' });
    const bad = await products.create({}, { waitIndexed: false });
    await products.waitForStatus(bad.id, 'failed');
    const s = await (await api.get('/api/admin/stats')).json();
    expect(s).toMatchObject({ totalProducts: 2, indexedProducts: 1, failedProducts: 1, indexedPercent: 50, status: 'degraded' });
    expect(s.indexedProducts + s.pendingProducts + s.failedProducts).toBe(s.totalProducts);
  });

  test('status thresholds: <50% down, <80% degraded, else healthy', async ({ api, products, stub }) => {
    for (let i = 0; i < 3; i++) await products.create();
    await stub.set({ embed: 'fail' });
    for (let i = 0; i < 2; i++) { const p = await products.create({}, { waitIndexed: false }); await products.waitForStatus(p.id, 'failed'); }
    expect((await (await api.get('/api/admin/stats')).json())).toMatchObject({ indexedPercent: 60, status: 'degraded' });
    for (let i = 0; i < 3; i++) { const p = await products.create({}, { waitIndexed: false }); await products.waitForStatus(p.id, 'failed'); }
    expect((await (await api.get('/api/admin/stats')).json())).toMatchObject({ indexedPercent: 38, status: 'down' });
  });

  test('GET /embeddings lists each product with status, dimensions and error', async ({ api, products, stub }) => {
    const ok = await products.create({ name: 'Indexed One' });
    await stub.set({ embed: 'fail' });
    const bad = await products.create({ name: 'Broken One' }, { waitIndexed: false });
    await products.waitForStatus(bad.id, 'failed');
    const rows = await (await api.get('/api/admin/embeddings')).json();
    const byId = Object.fromEntries(rows.map((r: any) => [r.productId, r]));
    expect(byId[ok.id]).toMatchObject({ productName: 'Indexed One', status: 'indexed', dimensions: 768 });
    expect(byId[bad.id]).toMatchObject({ productName: 'Broken One', status: 'failed' });
    expect(byId[bad.id].error).toContain('stub embedding failure');
  });

  test('embedding failure keeps the product itself (create still 201)', async ({ api, products, stub }) => {
    await stub.set({ embed: 'fail' });
    const p = await products.create({}, { waitIndexed: false });
    const failed = await products.waitForStatus(p.id, 'failed');
    expect(failed.embeddingError).toBeTruthy();
    expect((await api.get(`/api/products/${p.id}`)).status()).toBe(200);
  });

  test('reindex repairs failed products and reports counts', async ({ api, products, stub }) => {
    await stub.set({ embed: 'fail' });
    const p = await products.create({}, { waitIndexed: false });
    await products.waitForStatus(p.id, 'failed');
    await stub.set({ embed: 'ok' });
    const res = await api.post('/api/admin/embeddings/reindex');
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ indexed: 1, failed: 0 });
    expect((await products.waitForStatus(p.id, 'indexed')).embeddingError).toBeNull();
  });

  test('reindex with provider still down → failed count, no 5xx', async ({ api, products, stub }) => {
    await products.create();
    await stub.set({ embed: 'fail' });
    const res = await api.post('/api/admin/embeddings/reindex');
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ indexed: 0, failed: 1 });
  });

  test('reindex on empty catalog → 0/0', async ({ api }) => {
    expect(await (await api.post('/api/admin/embeddings/reindex')).json()).toEqual({ indexed: 0, failed: 0 });
  });

  test('concurrent reindex → second call gets 409', async ({ api, products, stub }) => {
    await products.create();
    await stub.set({ delayMs: 1500 });
    const first = api.post('/api/admin/embeddings/reindex');
    await new Promise((r) => setTimeout(r, 300));
    const second = await api.post('/api/admin/embeddings/reindex');
    expect(second.status()).toBe(409);
    expect(await second.json()).toEqual({ error: 'A re-index is already running' });
    expect((await first).status()).toBe(200);
  });

  test('update re-embeds so search reflects the new content', async ({ api, products }) => {
    const p = await products.create({ name: 'Aurora Headphones', description: 'audio', category: 'Audio' });
    await api.put(`/api/products/${p.id}`, { data: { name: 'Sturdy Hammer', description: 'tools', category: 'Tools' } });
    await products.waitForStatus(p.id, 'indexed');
    await expect.poll(async () => (await (await api.get('/api/ai/search?q=hammer')).json()).results[0]?.productName).toBe('Sturdy Hammer');
    expect((await (await api.get('/api/ai/search?q=headphones')).json()).results).toEqual([]);
  });
});
