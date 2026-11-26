import { test, expect } from '../../fixtures';
import { openAdmin } from '../../fixtures/pages';

test.describe('Admin – AI Index (embeddings)', () => {
  test('empty catalog message', async ({ page }) => {
    await openAdmin(page, 'AI Index');
    await expect(page.getByText('No products found. Add products first.')).toBeVisible();
  });

  test('shows per-product status: indexed (768d) and failed (with reason tooltip)', async ({ page, products, stub }) => {
    const ok = await products.create({ name: 'Good One' });
    await stub.set({ embed: 'fail' });
    const bad = await products.create({ name: 'Bad One' }, { waitIndexed: false });
    await products.waitForStatus(bad.id, 'failed');
    await openAdmin(page, 'AI Index');
    const okCard = page.locator('div.rounded-xl', { hasText: 'Good One' });
    const badCard = page.locator('div.rounded-xl', { hasText: 'Bad One' });
    await expect(okCard).toContainText('768d');
    await expect(okCard).toContainText(`#${ok.id.slice(0, 6)}`);
    await expect(badCard.getByText('failed', { exact: true })).toBeVisible();
    await expect(badCard.getByText('failed', { exact: true })).toHaveAttribute('title', /stub embedding failure/);
    await expect(page.getByText('1 of 2 products indexed.')).toBeVisible();
  });

  test('Re-index repairs failed products, shows success, and refreshes the list', async ({ page, products, stub, api }) => {
    await stub.set({ embed: 'fail' });
    const bad = await products.create({ name: 'Fixme' }, { waitIndexed: false });
    await products.waitForStatus(bad.id, 'failed');
    await stub.set({ embed: 'ok' });
    await openAdmin(page, 'AI Index');
    await expect(page.locator('div.rounded-xl', { hasText: 'Fixme' })).toContainText('failed');
    await page.getByRole('button', { name: 'Re-index' }).click();
    await expect(page.getByRole('button', { name: 'Re-indexed' })).toBeVisible();
    await expect(page.locator('div.rounded-xl', { hasText: 'Fixme' })).toContainText('768d');
    expect(await (await api.get('/api/admin/stats')).json()).toMatchObject({ indexedProducts: 1, failedProducts: 0 });
  });

  test('Re-index button is disabled with "Indexing…" while running (no double trigger)', async ({ page, products, stub }) => {
    await products.create();
    await stub.set({ delayMs: 1500 });
    await openAdmin(page, 'AI Index');
    let calls = 0;
    page.on('request', (r) => r.url().includes('/embeddings/reindex') && calls++);
    await page.getByRole('button', { name: 'Re-index' }).click();
    const busy = page.getByRole('button', { name: 'Indexing…' });
    await expect(busy).toBeDisabled();
    await busy.click({ force: true }).catch(() => {});
    await expect(page.getByRole('button', { name: 'Re-indexed' })).toBeVisible({ timeout: 10_000 });
    expect(calls).toBe(1);
  });

  test('409 "already running" is shown as an error banner', async ({ page, products }) => {
    await products.create();
    await openAdmin(page, 'AI Index');
    await page.route('**/embeddings/reindex', (route) => route.fulfill({ status: 409, json: { error: 'A re-index is already running' } }));
    await page.getByRole('button', { name: 'Re-index' }).click();
    await expect(page.getByText('A re-index is already running')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Re-index' })).toBeEnabled();
  });

  test('server error / network error on re-index → error banner and button recovers', async ({ page, products }) => {
    await products.create();
    await openAdmin(page, 'AI Index');
    await page.route('**/embeddings/reindex', (route) => route.fulfill({ status: 500, json: { error: 'Reindex failed' } }));
    await page.getByRole('button', { name: 'Re-index' }).click();
    await expect(page.getByText('Reindex failed')).toBeVisible();
    await page.unroute('**/embeddings/reindex');
    await page.route('**/embeddings/reindex', (route) => route.abort('connectionfailed'));
    await page.getByRole('button', { name: 'Re-index' }).click();
    await expect(page.locator('.text-stamp-red').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Re-index' })).toBeEnabled();
  });

  test('embeddings list API failure → error banner', async ({ page }) => {
    await page.route('**/api/admin/embeddings', (route) => route.fulfill({ status: 500, json: { error: 'Failed to fetch embeddings' } }));
    await openAdmin(page, 'AI Index');
    await expect(page.getByText('Failed to fetch embeddings')).toBeVisible();
  });

  test('Re-index with provider still down reports the failures instead of success', async ({ page, products, stub }) => {
    await products.create({ name: 'Stuck' });
    await stub.set({ embed: 'fail' });
    await openAdmin(page, 'AI Index');
    await page.getByRole('button', { name: 'Re-index' }).click();
    await expect(page.getByRole('button', { name: 'Indexing…' })).toBeHidden({ timeout: 8000 });
    await expect(page.getByRole('button', { name: 'Re-indexed' })).toHaveCount(0);
    await expect(page.getByText(/Re-index finished with 1 failure/)).toBeVisible();
    await expect(page.locator('div.rounded-xl', { hasText: 'Stuck' })).toContainText('failed');
  });
});
