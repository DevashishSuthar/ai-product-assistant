import { test, expect, uniq } from '../../fixtures';

const valid = () => ({ name: uniq('Widget'), description: 'A test widget', category: 'Tools', price: 2500 });
const MISSING_UUID = '00000000-0000-4000-8000-000000000000';

test.describe('Products API – CRUD', () => {
  test('POST creates a product (201) with expected shape and pending status', async ({ api }) => {
    const input = valid();
    const res = await api.post('/api/products', { data: input });
    expect(res.status()).toBe(201);
    const p = await res.json();
    expect(p).toMatchObject({ ...input, embeddingStatus: expect.stringMatching(/pending|indexed/) });
    expect(p.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(p.createdAt).toBeTruthy();
  });

  test('GET list returns created products; GET by id returns the same product', async ({ api, products }) => {
    const a = await products.create({ name: uniq('A') });
    const b = await products.create({ name: uniq('B') });
    const list = await (await api.get('/api/products')).json();
    expect(list.map((p: any) => p.id).sort()).toEqual([a.id, b.id].sort());
    const one = await api.get(`/api/products/${a.id}`);
    expect(one.status()).toBe(200);
    expect((await one.json()).name).toBe(a.name);
  });

  test('GET list on empty DB returns []', async ({ api }) => {
    const res = await api.get('/api/products');
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual([]);
  });

  test('PUT updates fields, persists, and re-indexes', async ({ api, products }) => {
    const p = await products.create();
    const res = await api.put(`/api/products/${p.id}`, { data: { name: 'Renamed', price: 4200 } });
    expect(res.status()).toBe(200);
    expect(await res.json()).toMatchObject({ id: p.id, name: 'Renamed', price: 4200, description: p.description });
    const fresh = await products.waitForStatus(p.id, 'indexed');
    expect(fresh.name).toBe('Renamed');
  });

  test('PUT with empty body is a no-op returning the product', async ({ api, products }) => {
    const p = await products.create();
    const res = await api.put(`/api/products/${p.id}`, { data: {} });
    expect(res.status()).toBe(200);
    expect((await res.json()).name).toBe(p.name);
  });

  test('DELETE removes product and its embedding', async ({ api, products }) => {
    const p = await products.create();
    const res = await api.delete(`/api/products/${p.id}`);
    expect(res.status()).toBe(200);
    expect(await res.json()).toMatchObject({ message: 'Product deleted', product: { id: p.id } });
    expect((await api.get(`/api/products/${p.id}`)).status()).toBe(404);
    const search = await (await api.get('/api/ai/search?q=Generic')).json();
    expect(search.results.find((r: any) => r.productId === p.id)).toBeUndefined();
  });

  test('DELETE twice returns 404 the second time', async ({ api, products }) => {
    const p = await products.create();
    await api.delete(`/api/products/${p.id}`);
    expect((await api.delete(`/api/products/${p.id}`)).status()).toBe(404);
  });
});

test.describe('Products API – validation', () => {
  for (const field of ['name', 'description', 'category', 'price'] as const) {
    test(`POST without "${field}" → 400`, async ({ api }) => {
      const body: Record<string, unknown> = valid();
      delete body[field];
      const res = await api.post('/api/products', { data: body });
      expect(res.status()).toBe(400);
      expect((await res.json()).error).toContain(`"${field}"`);
    });
  }

  const badPrices: [string, unknown][] = [['negative', -1], ['decimal', 10.5], ['text', 'abc'], ['object', {}], ['array', [1]], ['boolean', true]];
  for (const [label, price] of badPrices) {
    test(`POST with ${label} price → 400`, async ({ api }) => {
      const res = await api.post('/api/products', { data: { ...valid(), price } });
      expect(res.status()).toBe(400);
      expect((await res.json()).error).toMatch(/price/);
    });
  }

  test('POST with whitespace-only name → 400', async ({ api }) => {
    const res = await api.post('/api/products', { data: { ...valid(), name: '   ' } });
    expect(res.status()).toBe(400);
  });

  test('POST with non-string name → 400', async ({ api }) => {
    expect((await api.post('/api/products', { data: { ...valid(), name: 123 } })).status()).toBe(400);
  });

  test('POST with array / null body → 400', async ({ api }) => {
    expect((await api.post('/api/products', { data: [] })).status()).toBe(400);
    expect((await api.post('/api/products', { data: 'null', headers: { 'content-type': 'application/json' } })).status()).toBe(400);
  });

  test('POST trims whitespace from text fields', async ({ api }) => {
    const res = await api.post('/api/products', { data: { ...valid(), name: '  Trim Me  ' } });
    expect((await res.json()).name).toBe('Trim Me');
  });

  test('price 0 is accepted', async ({ api }) => {
    expect((await api.post('/api/products', { data: { ...valid(), price: 0 } })).status()).toBe(201);
  });

  test('mass assignment: id/createdAt/embeddingStatus in body are ignored', async ({ api }) => {
    const res = await api.post('/api/products', {
      data: { ...valid(), id: MISSING_UUID, embeddingStatus: 'indexed', embeddingError: 'x', createdAt: '2000-01-01T00:00:00Z' },
    });
    expect(res.status()).toBe(201);
    const p = await res.json();
    expect(p.id).not.toBe(MISSING_UUID);
    expect(p.createdAt).not.toContain('2000-01-01');
    expect(p.embeddingStatus).not.toBe('failed');
    expect(p.embeddingError).toBeNull();
  });

  test('PUT with invalid field type → 400', async ({ api, products }) => {
    const p = await products.create();
    expect((await api.put(`/api/products/${p.id}`, { data: { price: -5 } })).status()).toBe(400);
    expect((await api.put(`/api/products/${p.id}`, { data: { name: '' } })).status()).toBe(400);
  });

  test('very long name (10k chars) is handled without a 5xx', async ({ api }) => {
    const res = await api.post('/api/products', { data: { ...valid(), name: 'x'.repeat(10_000) } });
    expect(res.status()).toBeLessThan(500);
  });

  test('body above 100kb → 413', async ({ api }) => {
    const res = await api.post('/api/products', { data: { ...valid(), description: 'y'.repeat(150_000) } });
    expect(res.status()).toBe(413);
    expect(await res.json()).toEqual({ error: 'Request body too large' });
  });

  test('malformed JSON → 400 "Invalid JSON body"', async ({ api }) => {
    const res = await api.post('/api/products', { data: '{"name": ', headers: { 'content-type': 'application/json' } });
    expect(res.status()).toBe(400);
    expect(await res.json()).toEqual({ error: 'Invalid JSON body' });
  });

  test('SQL-injection-like and HTML strings are stored verbatim (parameterised queries)', async ({ api }) => {
    const name = `Robert'); DROP TABLE products;-- <script>alert(1)</script>`;
    const res = await api.post('/api/products', { data: { ...valid(), name } });
    expect(res.status()).toBe(201);
    const list = await (await api.get('/api/products')).json();
    expect(list.map((p: any) => p.name)).toContain(name);
  });

  test('unicode / emoji names round-trip', async ({ api }) => {
    const name = 'हेडफ़ोन 🎧 日本語';
    const p = await (await api.post('/api/products', { data: { ...valid(), name } })).json();
    expect((await (await api.get(`/api/products/${p.id}`)).json()).name).toBe(name);
  });

  test('duplicate products with identical data are accepted (no uniqueness rule)', async ({ api, products }) => {
    const data = valid();
    const a = await api.post('/api/products', { data });
    const b = await api.post('/api/products', { data });
    expect([a.status(), b.status()]).toEqual([201, 201]);
    expect(await products.count()).toBe(2);
  });
});

test.describe('Products API – invalid ids', () => {
  for (const method of ['get', 'put', 'delete'] as const) {
    test(`${method.toUpperCase()} /products/not-a-uuid → 400`, async ({ api }) => {
      const res = await api[method]('/api/products/not-a-uuid', method === 'put' ? { data: { name: 'x' } } : undefined);
      expect(res.status()).toBe(400);
      expect(await res.json()).toEqual({ error: 'Invalid product id' });
    });

    test(`${method.toUpperCase()} /products/<unknown uuid> → 404`, async ({ api }) => {
      const res = await api[method](`/api/products/${MISSING_UUID}`, method === 'put' ? { data: { name: 'x' } } : undefined);
      expect(res.status()).toBe(404);
      expect(await res.json()).toEqual({ error: 'Product not found' });
    });
  }

  test('SQL-injection in id → 400', async ({ api }) => {
    expect((await api.get(`/api/products/${encodeURIComponent("1' OR '1'='1")}`)).status()).toBe(400);
  });
});

test.describe('Products API – AI description generation', () => {
  test('returns generated description from the LLM', async ({ api, stub }) => {
    await stub.set({ reply: 'A superb gadget.' });
    const res = await api.post('/api/products/ai/generate-description', { data: { productId: 'p1', productName: 'Gadget', category: 'Tech' } });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ productId: 'p1', aiDescription: 'A superb gadget.' });
    expect(new Date(body.generatedAt).getTime()).not.toBeNaN();
    const [req] = await stub.llmRequests();
    expect(req.messages[0].content).toContain('Gadget');
  });

  test('missing productName → 400', async ({ api }) => {
    const res = await api.post('/api/products/ai/generate-description', { data: { productId: 'p1' } });
    expect(res.status()).toBe(400);
    expect(await res.json()).toEqual({ error: 'productId and productName are required' });
  });

  test('LLM failure → 500 with generic error (no provider details leaked)', async ({ api, stub }) => {
    await stub.set({ llm: 'fail' });
    const res = await api.post('/api/products/ai/generate-description', { data: { productId: 'p1', productName: 'Gadget' } });
    expect(res.status()).toBe(500);
    expect(await res.json()).toEqual({ error: 'Failed to generate AI description' });
  });

  test('empty LLM response → 500', async ({ api, stub }) => {
    await stub.set({ llm: 'empty' });
    const res = await api.post('/api/products/ai/generate-description', { data: { productId: 'p1', productName: 'Gadget' } });
    expect(res.status()).toBe(500);
  });
});
