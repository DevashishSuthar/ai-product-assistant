import { test, expect } from '../../fixtures';
import { openStore, catalog, primaryNav } from '../../fixtures/pages';

const seed = async (products: any) => {
  await products.create({ name: 'Swift Runner', description: 'Lightweight road shoe', category: 'Running', price: 4500 });
  await products.create({ name: 'Bass Pro Headphones', description: 'Over-ear studio sound', category: 'Headphones', price: 12000 });
  await products.create({ name: 'Zephyr Laptop', description: 'Thin and light ultrabook', category: 'Laptops', price: 85000 });
};

test.describe('Storefront – loading & navigation', () => {
  test('loads with title, nav, welcome message and no console errors', async ({ page, products }) => {
    await seed(products);
    const errors: string[] = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await openStore(page);
    await expect(page).toHaveTitle(/.+/);
    await expect(primaryNav(page).getByRole('button', { name: 'Storefront' })).toHaveAttribute('aria-current', 'page');
    await expect(page.getByText("Hello! I'm your AI product assistant")).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Catalog' })).toBeVisible();
    await expect(catalog(page).getByText('3 items')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('switches between Storefront and Back office', async ({ page }) => {
    await openStore(page);
    await primaryNav(page).getByRole('button', { name: 'Back office' }).click();
    await expect(page.getByRole('navigation', { name: 'Back office' })).toBeVisible();
    await expect(primaryNav(page).getByRole('button', { name: 'Back office' })).toHaveAttribute('aria-current', 'page');
    await primaryNav(page).getByRole('button', { name: 'Storefront' }).click();
    await expect(page.getByRole('log', { name: 'Conversation' })).toBeVisible();
  });
});

test.describe('Storefront – product list', () => {
  test('shows name, category, description and ₹ price (en-IN grouping) for every product', async ({ page, products }) => {
    await seed(products);
    await openStore(page);
    const card = catalog(page).getByRole('button', { name: /Zephyr Laptop/ });
    await expect(card).toContainText('Laptops');
    await expect(card).toContainText('Thin and light ultrabook');
    await expect(card).toContainText('₹85,000');
    await expect(catalog(page).getByRole('button', { name: /Swift Runner/ })).toContainText('₹4,500');
  });

  test('empty catalog shows the empty state and recovers via "Show all products"', async ({ page }) => {
    await openStore(page);
    await expect(catalog(page).getByText('0 items')).toBeVisible();
    await expect(catalog(page).getByText('No products match this filter')).toBeVisible();
    await catalog(page).getByRole('button', { name: 'Headphones', exact: true }).click();
    await catalog(page).getByRole('button', { name: 'Show all products' }).click();
    await expect(catalog(page).getByRole('button', { name: 'All', exact: true })).toHaveAttribute('aria-pressed', 'true');
  });

  test('shows skeleton placeholders while products load', async ({ page, products }) => {
    await seed(products);
    await page.route('**/api/products', async (route) => { await new Promise((r) => setTimeout(r, 1500)); await route.continue(); });
    await page.goto('/');
    await expect(page.locator('aside .skeleton')).toHaveCount(4);
    await expect(catalog(page).getByRole('button', { name: /Swift Runner/ })).toBeVisible();
    await expect(page.locator('aside .skeleton')).toHaveCount(0);
  });

  test('singular "1 item" label', async ({ page, products }) => {
    await products.create({ name: 'Solo', category: 'Running' });
    await openStore(page);
    await expect(catalog(page).getByText('1 item', { exact: true })).toBeVisible();
  });

  test('API failure is communicated to the user (not shown as an empty filter result)', async ({ page }) => {
    await page.route('**/api/products', (route) => route.fulfill({ status: 500, json: { error: 'boom' } }));
    await openStore(page);
    await expect(catalog(page).getByRole('alert')).toContainText("Couldn't load products");
    await expect(catalog(page).getByText('No products match this filter')).toHaveCount(0);
  });
});

test.describe('Storefront – filters & currency', () => {
  test.beforeEach(async ({ products }) => { await seed(products); });

  test('category chips filter by exact category', async ({ page }) => {
    await openStore(page);
    for (const [chip, shown, hidden] of [
      ['Running', 'Swift Runner', 'Zephyr Laptop'],
      ['Headphones', 'Bass Pro Headphones', 'Swift Runner'],
      ['Laptops', 'Zephyr Laptop', 'Bass Pro Headphones'],
    ] as const) {
      await catalog(page).getByRole('button', { name: chip, exact: true }).click();
      await expect(catalog(page).getByRole('button', { name: chip, exact: true })).toHaveAttribute('aria-pressed', 'true');
      await expect(catalog(page).getByRole('button', { name: new RegExp(shown) })).toBeVisible();
      await expect(catalog(page).getByRole('button', { name: new RegExp(hidden) })).toHaveCount(0);
      await expect(catalog(page).getByText('1 item', { exact: true })).toBeVisible();
    }
  });

  test('price chips use strict "under" thresholds', async ({ page, products }) => {
    await products.create({ name: 'Exactly Five Thousand', category: 'Misc', price: 5000 });
    await openStore(page);
    await catalog(page).getByRole('button', { name: 'Under ₹5000' }).click();
    await expect(catalog(page).getByRole('button', { name: /Swift Runner/ })).toBeVisible();
    await expect(catalog(page).getByRole('button', { name: /Exactly Five Thousand/ })).toHaveCount(0);
    await catalog(page).getByRole('button', { name: 'Under ₹15000' }).click();
    await expect(catalog(page).getByRole('button', { name: /Bass Pro/ })).toBeVisible();
    await expect(catalog(page).getByRole('button', { name: /Zephyr/ })).toHaveCount(0);
    await expect(catalog(page).getByText('3 items')).toBeVisible();
  });

  test('"All" restores every product', async ({ page }) => {
    await openStore(page);
    await catalog(page).getByRole('button', { name: 'Laptops', exact: true }).click();
    await catalog(page).getByRole('button', { name: 'All', exact: true }).click();
    await expect(catalog(page).getByText('3 items')).toBeVisible();
  });

  test('currency toggle converts using the display rate (INR/83)', async ({ page }) => {
    await openStore(page);
    const group = page.getByRole('group', { name: 'Currency' });
    await group.getByRole('button', { name: '$' }).click();
    await expect(group.getByRole('button', { name: '$' })).toHaveAttribute('aria-pressed', 'true');
    await expect(catalog(page).getByRole('button', { name: /Swift Runner/ })).toContainText('$54.22');
    await expect(catalog(page).getByRole('button', { name: /Zephyr Laptop/ })).toContainText('$1024.10');
    await group.getByRole('button', { name: '₹' }).click();
    await expect(catalog(page).getByRole('button', { name: /Swift Runner/ })).toContainText('₹4,500');
  });
});

test.describe('Storefront – product detail dialog', () => {
  test.beforeEach(async ({ products }) => { await seed(products); });

  test('opens with product details and closes via Close button, Escape and backdrop', async ({ page }) => {
    await openStore(page);
    const open = () => catalog(page).getByRole('button', { name: /Bass Pro Headphones/ }).click();
    await open();
    const dialog = page.getByRole('dialog', { name: 'Bass Pro Headphones' });
    await expect(dialog).toContainText('Headphones');
    await expect(dialog).toContainText('Over-ear studio sound');
    await expect(dialog).toContainText('₹12,000');
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();
    await open(); await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await open(); await page.mouse.click(5, 5);
    await expect(dialog).toBeHidden();
  });

  test('dialog price follows the selected currency', async ({ page }) => {
    await openStore(page);
    await page.getByRole('group', { name: 'Currency' }).getByRole('button', { name: '$' }).click();
    await catalog(page).getByRole('button', { name: /Bass Pro/ }).click();
    await expect(page.getByRole('dialog')).toContainText('$144.58');
  });
});
