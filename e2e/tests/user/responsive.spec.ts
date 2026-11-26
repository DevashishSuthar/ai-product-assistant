import { test, expect } from '../../fixtures';
import { openStore, ask, conversation, catalog, primaryNav, adminNav } from '../../fixtures/pages';

// Runs on desktop (1440), tablet (820) and mobile (390) projects; the `lg` breakpoint is 1024px.
test.describe('Responsive layout', () => {
  test.beforeEach(async ({ products }) => {
    await products.create({ name: 'Aurora Headphones', description: 'wireless audio', category: 'Headphones', price: 9000 });
  });

  test('storefront layout matches the viewport (split view vs tabs)', async ({ page }) => {
    await openStore(page);
    const width = page.viewportSize()!.width;
    const tablist = page.getByRole('tablist');
    if (width >= 1024) {
      await expect(tablist).toBeHidden();
      await expect(catalog(page)).toBeVisible();
      await expect(conversation(page)).toBeVisible();
    } else {
      await expect(tablist).toBeVisible();
      await expect(page.getByRole('tab', { name: 'Chat' })).toHaveAttribute('aria-selected', 'true');
      await expect(conversation(page)).toBeVisible();
      await expect(catalog(page)).toBeHidden();
      await page.getByRole('tab', { name: 'Products' }).click();
      await expect(catalog(page)).toBeVisible();
      await expect(conversation(page)).toBeHidden();
      await expect(catalog(page).getByRole('button', { name: /Aurora Headphones/ })).toBeVisible();
    }
  });

  test('no horizontal page overflow on storefront and admin', async ({ page }) => {
    await openStore(page);
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(await overflow()).toBeLessThanOrEqual(0);
    await primaryNav(page).getByRole('button', { name: 'Back office' }).click();
    await expect(adminNav(page)).toBeVisible();
    expect(await overflow()).toBeLessThanOrEqual(0);
  });

  test('chat works end-to-end at this viewport and sources are reachable in the Products tab', async ({ page, stub }) => {
    await stub.set({ reply: 'Try the Aurora Headphones.' });
    await openStore(page);
    await ask(page, 'headphones');
    await expect(conversation(page).getByText('Try the Aurora Headphones.')).toBeVisible();
    if (page.viewportSize()!.width < 1024) {
      await page.getByRole('tab', { name: 'Products' }).click();
    }
    await expect(page.getByRole('heading', { name: 'Recommended for you' })).toBeVisible();
    await expect(catalog(page).locator('article')).toHaveCount(1);
  });

  test('admin tabs are all reachable', async ({ page }) => {
    await openStore(page);
    await primaryNav(page).getByRole('button', { name: 'Back office' }).click();
    for (const tab of ['Dashboard', 'Products', 'AI Index', 'Chat logs', 'System Health']) {
      await adminNav(page).getByRole('button', { name: tab }).click();
      await expect(page.getByRole('heading', { name: tab, level: 2, exact: true })).toBeVisible();
    }
  });

  test('primary nav remains operable (labels may collapse on very narrow screens)', async ({ page }) => {
    await openStore(page);
    await expect(primaryNav(page).getByRole('button')).toHaveCount(2);
    for (const b of await primaryNav(page).getByRole('button').all()) await expect(b).toBeVisible();
  });
});
