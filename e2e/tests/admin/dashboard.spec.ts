import { test, expect } from '../../fixtures';
import { openAdmin, adminNav } from '../../fixtures/pages';


test.describe('Admin – dashboard', () => {
  test('empty system: zero stats, "Down" badge, no queries', async ({ page }) => {
    await openAdmin(page, 'Dashboard');
    await expect(page.getByText('Total Products')).toBeVisible();
    await expect(page.getByText('Down', { exact: true })).toBeVisible();
    await expect(page.getByText('0% indexed')).toBeVisible();
    await expect(page.getByText('No queries yet')).toBeVisible();
    await expect(page.getByText('Degraded Performance')).toBeVisible();
  });

  test('stats on screen match /api/admin/stats (healthy)', async ({ page, api, products }) => {
    for (let i = 0; i < 3; i++) await products.create();
    const s = await (await api.get('/api/admin/stats')).json();
    expect(s).toMatchObject({ totalProducts: 3, indexedProducts: 3, status: 'healthy' });
    await openAdmin(page, 'Dashboard');
    await expect(page.getByText('Healthy', { exact: true })).toBeVisible();
    await expect(page.getByText('100% indexed')).toBeVisible();
    await expect(page.getByText('All Systems Operational')).toBeVisible();
    for (const [label, value] of [['Total Products', 3], ['Indexed', 3], ['Pending', 0], ['Failed', 0]] as const) {
      await expect(page.locator('div.bg-card', { has: page.getByText(label, { exact: true }) }).filter({ hasText: String(value) }).first()).toBeVisible();
    }
  });

  test('failed embeddings surface as Failed count and Degraded status', async ({ page, products, stub, api }) => {
    await products.create();
    await stub.set({ embed: 'fail' });
    const bad = await products.create({}, { waitIndexed: false });
    await products.waitForStatus(bad.id, 'failed');
    await openAdmin(page, 'Dashboard');
    await expect(page.getByText('Degraded', { exact: true })).toBeVisible();
    await expect(page.getByText('50% indexed')).toBeVisible();
    const s = await (await api.get('/api/admin/stats')).json();
    expect(s.failedProducts).toBe(1);
    await expect(page.getByText('Embedding Health')).toBeVisible();
  });

  test('stats API failure → "Down" badge, error text and "Status Unavailable"', async ({ page }) => {
    await page.route('**/api/admin/stats', (route) => route.fulfill({ status: 500, json: { error: 'Failed to fetch stats' } }));
    await openAdmin(page, 'Dashboard');
    await expect(page.getByText(/Failed to fetch stats — make sure the backend is running/)).toBeVisible();
    await expect(page.getByText('Status Unavailable')).toBeVisible();
  });

  test('stats network failure is handled without crashing', async ({ page }) => {
    await page.route('**/api/admin/stats', (route) => route.abort('connectionrefused'));
    await openAdmin(page, 'Dashboard');
    await expect(page.getByText('Status Unavailable')).toBeVisible();
    await expect(adminNav(page)).toBeVisible();
  });

  test('stats loading skeleton is shown while the request is pending', async ({ page }) => {
    await page.route('**/api/admin/stats', async (route) => { await new Promise((r) => setTimeout(r, 1200)); await route.continue(); });
    await openAdmin(page, 'Dashboard');
    await expect(page.locator('.skeleton').first()).toBeVisible();
    await expect(page.getByText('Total Products')).toBeVisible();
  });

  test('recent queries show the latest 3 chat logs; "View all" opens Chat logs; re-index shortcut opens AI Index', async ({ page, api }) => {
    for (const q of ['q-one', 'q-two', 'q-three', 'q-four']) await api.post('/api/chat-logs', { data: { sessionId: 's', userQuery: q, aiResponse: 'a' } });
    await openAdmin(page, 'Dashboard');
    const recent = page.locator('div.bg-card', { hasText: 'Recent Queries' });
    await expect(recent.getByText(/^q-/)).toHaveCount(3);
    await expect(recent.getByText('q-four')).toBeVisible();
    await expect(recent.getByText('q-one')).toHaveCount(0);
    await recent.getByRole('button', { name: /View all/ }).click();
    await expect(page.getByRole('heading', { name: 'Chat logs', level: 2 })).toBeVisible();
    await adminNav(page).getByRole('button', { name: 'Dashboard' }).click();
    await page.getByRole('button', { name: 'Re-index products' }).click();
    await expect(page.getByRole('heading', { name: 'AI Index', level: 2 })).toBeVisible();
  });

  test('no console errors while navigating every admin tab', async ({ page, products }) => {
    await products.create();
    const errors: string[] = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await openAdmin(page, 'Dashboard');
    for (const tab of ['Products', 'AI Index', 'Chat logs', 'System Health', 'Dashboard'] as const) {
      await adminNav(page).getByRole('button', { name: tab }).click();
      await page.waitForLoadState('networkidle');
    }
    expect(errors).toEqual([]);
  });
});
