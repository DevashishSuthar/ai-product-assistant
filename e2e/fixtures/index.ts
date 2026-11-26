import { test as base, expect, request as pwRequest, type APIRequestContext } from '@playwright/test';
import { API_URL, STUB_URL } from '../utils/env';
import { getPool, truncateAll } from '../utils/dbGuard';
import type { StubMode } from '../utils/stubServer';

export interface Product { id: string; name: string; description: string; category: string; price: number; embeddingStatus: string; embeddingError: string | null }
export interface ProductInput { name?: string; description?: string; category?: string; price?: number }

let counter = 0;
export const uniq = (prefix = 'E2E') => `${prefix} ${Date.now().toString(36)}${(counter++).toString(36)}`;

class Stub {
  constructor(private ctx: APIRequestContext) {}
  async set(patch: Partial<{ embed: StubMode; llm: StubMode; delayMs: number; reply: string }>) {
    await this.ctx.post('/__control', { data: patch });
  }
  async reset() { await this.ctx.post('/__control', { data: { reset: true } }); }
  async llmRequests(): Promise<any[]> { return (await (await this.ctx.get('/__requests')).json()).llmRequests; }
  async embedRequests(): Promise<number> { return (await (await this.ctx.get('/__requests')).json()).embedRequests; }
}

class Products {
  constructor(private api: APIRequestContext) {}
  async create(input: ProductInput = {}, opts: { waitIndexed?: boolean } = { waitIndexed: true }): Promise<Product> {
    const data = { name: uniq('Product'), description: 'Generic test item', category: 'Misc', price: 1000, ...input };
    const res = await this.api.post('/api/products', { data });
    expect(res.status(), await res.text()).toBe(201);
    const product: Product = await res.json();
    return opts.waitIndexed === false ? product : this.waitForStatus(product.id, 'indexed');
  }
  async waitForStatus(id: string, status: 'indexed' | 'failed' | 'pending'): Promise<Product> {
    let last: Product | undefined;
    await expect.poll(async () => { last = await (await this.api.get(`/api/products/${id}`)).json(); return last?.embeddingStatus; }, { timeout: 10_000 }).toBe(status);
    return last!;
  }
  async list(): Promise<Product[]> { return (await this.api.get('/api/products')).json(); }
  async count(): Promise<number> {
    const { rows } = await getPool().query('SELECT count(*)::int AS n FROM products');
    return rows[0].n;
  }
}

type Fixtures = { api: APIRequestContext; stub: Stub; products: Products; cleanState: void; pageErrors: string[] };

export const test = base.extend<Fixtures>({
  api: async ({}, use) => {
    const ctx = await pwRequest.newContext({ baseURL: API_URL });
    await use(ctx);
    await ctx.dispose();
  },
  stub: async ({}, use) => {
    const ctx = await pwRequest.newContext({ baseURL: STUB_URL });
    await use(new Stub(ctx));
    await ctx.dispose();
  },
  // Every test starts from an empty e2e database and a healthy AI stub.
  cleanState: [async ({ stub }, use) => {
    await stub.reset();
    await truncateAll();
    await use();
    await stub.reset();
  }, { auto: true }],
  products: async ({ api }, use) => { await use(new Products(api)); },
  // Uncaught page exceptions fail the test automatically.
  pageErrors: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await use(errors);
    expect(errors, 'uncaught page errors').toEqual([]);
  }, { auto: true }],
});

export { expect, pwRequest as request };
