import { test, expect } from '../../fixtures';
import { openAdmin } from '../../fixtures/pages';

test.describe('Admin – chat logs', () => {
  test('empty state', async ({ page }) => {
    await openAdmin(page, 'Chat logs');
    await expect(page.getByText('No chat logs yet.')).toBeVisible();
    await expect(page.getByText('0 conversations recorded')).toBeVisible();
  });

  test('lists conversations newest-first; row expands to show full response and metadata', async ({ page, api }) => {
    const long = 'word '.repeat(60).trim();
    await api.post('/api/chat-logs', { data: { sessionId: 'sess-A', userQuery: 'older question', aiResponse: 'short', messageCount: 2 } });
    const { id } = await (await api.post('/api/chat-logs', { data: { sessionId: 'sess-B', userQuery: 'newer question', aiResponse: long, messageCount: 4 } })).json();
    await openAdmin(page, 'Chat logs');
    await expect(page.getByText('2 conversations recorded')).toBeVisible();
    const rows = page.locator('tbody tr');
    await expect(rows.first()).toContainText('newer question');
    await expect(rows.first()).toContainText('…'); // truncated preview (>110 chars)
    await rows.first().click();
    await expect(page.getByText('Full AI Response')).toBeVisible();
    await expect(page.getByText(long)).toBeVisible();
    await expect(page.getByText('Session: sess-B')).toBeVisible();
    await expect(page.getByText('4 messages')).toBeVisible();
    await expect(page.getByText(id)).toBeVisible();
    await rows.first().click();
    await expect(page.getByText('Full AI Response')).toBeHidden();
  });

  test('HTML in logs is rendered as text', async ({ page, api }) => {
    await api.post('/api/chat-logs', { data: { sessionId: 's', userQuery: '<img src=x onerror="window.__xss=1">', aiResponse: '<script>window.__xss=1</script>' } });
    await openAdmin(page, 'Chat logs');
    await page.locator('tbody tr').first().click();
    expect(await page.evaluate(() => (window as any).__xss)).toBeUndefined();
    await expect(page.locator('tbody img')).toHaveCount(0);
  });

  test('API failure → error banner', async ({ page }) => {
    await page.route('**/api/chat-logs', (route) => route.fulfill({ status: 500, json: { error: 'Failed to fetch chat logs' } }));
    await openAdmin(page, 'Chat logs');
    await expect(page.getByText('Failed to fetch chat logs')).toBeVisible();
  });
});

test.describe('Admin – System Health (retrieval debug)', () => {
  test('Search is disabled for blank input; query returns ranked chunks with similarity %', async ({ page, products }) => {
    await products.create({ name: 'Aurora Headphones', description: 'wireless audio', category: 'Audio' });
    await openAdmin(page, 'System Health');
    const input = page.getByPlaceholder('Type any query to test retrieval…');
    await expect(page.getByRole('button', { name: 'Search', exact: true })).toBeDisabled();
    await input.fill('   ');
    await expect(page.getByRole('button', { name: 'Search', exact: true })).toBeDisabled();
    await input.fill('headphones');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(page.getByText('Retrieved Chunks')).toBeVisible();
    await expect(page.getByText('1 results')).toBeVisible();
    const card = page.locator('div.bg-card', { hasText: 'Aurora Headphones' }).first();
    await expect(card).toContainText('01');
    await expect(card).toContainText('Audio');
    await expect(card).toContainText(/\d+\.\d%/);
  });

  test('suggested query chips run a search', async ({ page, products }) => {
    await products.create({ name: 'Aurora Headphones', description: 'wireless audio', category: 'Audio' });
    await openAdmin(page, 'System Health');
    await page.getByRole('button', { name: 'Top audio products' }).click();
    await expect(page.getByText('Retrieved Chunks')).toBeVisible();
  });

  test('no matches → empty message', async ({ page, products }) => {
    await products.create({ name: 'Aurora Headphones', description: 'wireless audio', category: 'Audio' });
    await openAdmin(page, 'System Health');
    await page.getByPlaceholder('Type any query to test retrieval…').fill('bananas');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(page.getByText('No chunks retrieved for this query')).toBeVisible();
  });

  test('embedding provider failure → error banner', async ({ page, stub }) => {
    await stub.set({ embed: 'fail' });
    await openAdmin(page, 'System Health');
    await page.getByPlaceholder('Type any query to test retrieval…').fill('x');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(page.locator('.text-stamp-red')).toContainText(/unavailable|failed/i);
  });

  test('slow search shows loading indicator', async ({ page, stub }) => {
    await stub.set({ delayMs: 1200 });
    await openAdmin(page, 'System Health');
    await page.getByPlaceholder('Type any query to test retrieval…').fill('x');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(page.getByText('Searching…')).toBeVisible();
    await expect(page.getByText('Searching…')).toBeHidden({ timeout: 10_000 });
  });
});
