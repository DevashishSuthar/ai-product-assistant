import { test, expect, uniq } from '../../fixtures';
import { openAdmin, openStore, catalog } from '../../fixtures/pages';
import { fillProductForm, form, row } from '../../fixtures/admin';

const valid = { category: 'Running', price: 4500, description: 'Light road shoe' };

test.describe('Admin – product list', () => {
  test('empty state with call-to-action that opens the create form', async ({ page }) => {
    await openAdmin(page, 'Products');
    await expect(page.getByText('0 products')).toBeVisible();
    await expect(page.getByText('No products yet')).toBeVisible();
    await page.getByRole('button', { name: 'Add your first product' }).click();
    await expect(page.getByRole('heading', { name: 'Product Entry' })).toBeVisible();
  });

  test('lists seeded products with name, category, description and price (cents → $)', async ({ page, products }) => {
    await products.create({ name: 'Swift Runner', ...valid });
    await products.create({ name: 'Bass Pro', category: 'Headphones', price: 12050, description: 'Studio' });
    await openAdmin(page, 'Products');
    await expect(page.getByText('2 products')).toBeVisible();
    const r = row(page, /Swift Runner/);
    await expect(r).toContainText('Running');
    await expect(r).toContainText('Light road shoe');
    await expect(r).toContainText('$45.00');
    await expect(row(page, /Bass Pro/)).toContainText('$120.50');
  });

  test('loading state, then API failure shows an error banner', async ({ page }) => {
    await page.route('**/api/products', (route) => route.fulfill({ status: 500, json: { error: 'Failed to fetch products' } }));
    await openAdmin(page, 'Products');
    await expect(page.getByText('Failed to fetch products').first()).toBeVisible();
  });

  test('network error shows an error banner and the page stays usable', async ({ page }) => {
    await page.route('**/api/products', (route) => route.abort('connectionrefused'));
    await openAdmin(page, 'Products');
    await expect(page.locator('.text-stamp-red').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'New Entry' })).toBeEnabled();
  });
});

test.describe('Admin – create', () => {
  test('creates a product via the UI; it persists (API), is indexed, and appears on the storefront', async ({ page, api, products }) => {
    const name = uniq('UI Product');
    await openAdmin(page, 'Products');
    await page.getByRole('button', { name: 'New Entry' }).click();
    await fillProductForm(page, { name, category: 'Running', price: 4500, description: 'Created through UI' });
    await page.getByRole('button', { name: 'File It' }).click();
    await expect(page.getByRole('heading', { name: 'Product Entry' })).toBeHidden();
    await expect(row(page, name)).toContainText('$45.00');

    const [created] = (await products.list()).filter((p) => p.name === name);
    expect(created).toMatchObject({ category: 'Running', price: 4500, description: 'Created through UI' });
    await products.waitForStatus(created.id, 'indexed');
    expect((await (await api.get('/api/admin/stats')).json()).totalProducts).toBe(1);

    await openStore(page);
    const card = catalog(page).getByRole('button', { name: new RegExp(name) });
    await expect(card).toContainText('₹4,500'); // same stored number rendered as rupees on the storefront
    await catalog(page).getByRole('button', { name: 'Running', exact: true }).click();
    await expect(card).toBeVisible();
  });

  test('newly created product is searchable by the AI once indexed', async ({ page, api, products }) => {
    await openAdmin(page, 'Products');
    await page.getByRole('button', { name: 'New Entry' }).click();
    await fillProductForm(page, { name: 'Quokka Backpack', category: 'Bags', price: 1999, description: 'rugged outdoor' });
    await page.getByRole('button', { name: 'File It' }).click();
    await expect(row(page, /Quokka Backpack/)).toBeVisible();
    await expect.poll(async () => (await (await api.get('/api/ai/search?q=quokka')).json()).results[0]?.productName).toBe('Quokka Backpack');
  });

  test('Cancel discards the form and creates nothing', async ({ page, products }) => {
    await openAdmin(page, 'Products');
    await page.getByRole('button', { name: 'New Entry' }).click();
    await fillProductForm(page, { name: 'Ghost', ...valid });
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('heading', { name: 'Product Entry' })).toBeHidden();
    expect(await products.count()).toBe(0);
    await page.getByRole('button', { name: 'New Entry' }).click();
    await expect(form.name(page)).toHaveValue(''); // form is reset
  });

  test('clicking the backdrop closes the modal', async ({ page }) => {
    await openAdmin(page, 'Products');
    await page.getByRole('button', { name: 'New Entry' }).click();
    await page.mouse.click(5, 5);
    await expect(page.getByRole('heading', { name: 'Product Entry' })).toBeHidden();
  });

  test('name input is focused when the modal opens', async ({ page }) => {
    await openAdmin(page, 'Products');
    await page.getByRole('button', { name: 'New Entry' }).click();
    await expect(form.name(page)).toBeFocused();
  });

  test('server-side validation errors are shown inline and the modal stays open (missing description)', async ({ page, products }) => {
    await openAdmin(page, 'Products');
    await page.getByRole('button', { name: 'New Entry' }).click();
    await fillProductForm(page, { name: 'No Desc', category: 'Misc', price: 100 });
    await page.getByRole('button', { name: 'File It' }).click();
    await expect(page.getByText('"description" must be a non-empty string').or(page.getByText('"description" is required'))).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Product Entry' })).toBeVisible();
    expect(await products.count()).toBe(0);
  });

  test('client validation: empty name and negative price', async ({ page, products }) => {
    await openAdmin(page, 'Products');
    await page.getByRole('button', { name: 'New Entry' }).click();
    await page.getByRole('button', { name: 'File It' }).click();
    await expect(page.getByText('Name is required')).toBeVisible();
    await fillProductForm(page, { name: '   ' });
    await page.getByRole('button', { name: 'File It' }).click();
    await expect(page.getByText('Name is required')).toBeVisible();
    await fillProductForm(page, { name: 'Neg', ...valid, price: -5 });
    await page.getByRole('button', { name: 'File It' }).click();
    await expect(page.getByText('Price cannot be negative')).toBeVisible();
    expect(await products.count()).toBe(0);
  });

  test('decimal price is rejected by the server and reported', async ({ page, products }) => {
    await openAdmin(page, 'Products');
    await page.getByRole('button', { name: 'New Entry' }).click();
    await fillProductForm(page, { name: 'Dec', ...valid, price: '10.5' });
    await page.getByRole('button', { name: 'File It' }).click();
    await expect(page.getByText('"price" must be a non-negative integer')).toBeVisible();
    expect(await products.count()).toBe(0);
  });

  test('server error (500) keeps the form open with the error message', async ({ page }) => {
    await openAdmin(page, 'Products');
    await page.route('**/api/products', (route) => route.request().method() === 'POST' ? route.fulfill({ status: 500, json: { error: 'Failed to create product' } }) : route.continue());
    await page.getByRole('button', { name: 'New Entry' }).click();
    await fillProductForm(page, { name: 'Boom', ...valid });
    await page.getByRole('button', { name: 'File It' }).click();
    await expect(page.getByText('Failed to create product')).toBeVisible();
    await expect(form.name(page)).toHaveValue('Boom'); // data not lost
  });

  test('network failure while saving shows an error and no duplicate is created', async ({ page, products }) => {
    await openAdmin(page, 'Products');
    await page.route('**/api/products', (route) => route.request().method() === 'POST' ? route.abort('connectionfailed') : route.continue());
    await page.getByRole('button', { name: 'New Entry' }).click();
    await fillProductForm(page, { name: 'Offline', ...valid });
    await page.getByRole('button', { name: 'File It' }).click();
    await expect(page.locator('p.text-stamp-red')).toBeVisible();
    expect(await products.count()).toBe(0);
  });

  test('double-clicking "File It" creates exactly one product', async ({ page, products }) => {
    await openAdmin(page, 'Products');
    await page.route('**/api/products', async (route) => { if (route.request().method() === 'POST') await new Promise((r) => setTimeout(r, 800)); await route.continue(); });
    await page.getByRole('button', { name: 'New Entry' }).click();
    await fillProductForm(page, { name: 'Once', ...valid });
    const save = page.getByRole('button', { name: 'File It' });
    await save.dblclick();
    await expect(page.getByRole('heading', { name: 'Product Entry' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Saving…' })).toHaveCount(0);
    expect(await products.count()).toBe(1);
  });

  test('very long name and description are accepted without breaking the layout', async ({ page, products }) => {
    const name = 'L'.repeat(300);
    await openAdmin(page, 'Products');
    await page.getByRole('button', { name: 'New Entry' }).click();
    await fillProductForm(page, { name, category: 'Misc', price: 1, description: 'D'.repeat(3000) });
    await page.getByRole('button', { name: 'File It' }).click();
    await expect(page.getByRole('heading', { name: 'Product Entry' })).toBeHidden();
    expect((await products.list())[0].name).toHaveLength(300);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('duplicate products are allowed (same data twice → two rows)', async ({ page, products }) => {
    await products.create({ name: 'Twin', ...valid });
    await openAdmin(page, 'Products');
    await page.getByRole('button', { name: 'New Entry' }).click();
    await fillProductForm(page, { name: 'Twin', ...valid });
    await page.getByRole('button', { name: 'File It' }).click();
    await expect(page.getByRole('row', { name: /Twin/ })).toHaveCount(2);
  });

  test('HTML in product name is rendered as text in admin and storefront (XSS)', async ({ page, products }) => {
    const name = '<img src=x onerror="window.__xss=1">Evil';
    await products.create({ name, ...valid });
    await openAdmin(page, 'Products');
    await expect(page.getByRole('cell', { name })).toBeVisible();
    await openStore(page);
    await expect(catalog(page).getByRole('button', { name: /Evil/ })).toContainText('<img src=x');
    expect(await page.evaluate(() => (window as any).__xss)).toBeUndefined();
  });
});

test.describe('Admin – edit', () => {
  test('edits a product; change is saved, re-indexed and reflected on storefront and in API', async ({ page, api, products }) => {
    const p = await products.create({ name: 'Old Name', ...valid });
    await openAdmin(page, 'Products');
    await row(page, /Old Name/).getByRole('button', { name: 'Edit' }).click();
    await expect(page.getByRole('heading', { name: 'Edit Entry' })).toBeVisible();
    await expect(form.name(page)).toHaveValue('Old Name'); // prefilled
    await expect(form.price(page)).toHaveValue('4500');
    await fillProductForm(page, { name: 'New Name', price: 9900, category: 'Laptops' });
    await page.getByRole('button', { name: 'Save Changes' }).click();
    await expect(row(page, /New Name/)).toContainText('$99.00');
    await expect(page.getByRole('row', { name: /Old Name/ })).toHaveCount(0);

    expect(await (await api.get(`/api/products/${p.id}`)).json()).toMatchObject({ name: 'New Name', price: 9900, category: 'Laptops', description: valid.description });
    await products.waitForStatus(p.id, 'indexed');
    await expect.poll(async () => (await (await api.get('/api/ai/search?q=New%20Name')).json()).results[0]?.productName).toBe('New Name');

    await openStore(page);
    await catalog(page).getByRole('button', { name: 'Laptops', exact: true }).click();
    await expect(catalog(page).getByRole('button', { name: /New Name/ })).toContainText('₹9,900');
  });

  test('edit validation: cleared name is blocked; server rejection shown', async ({ page, products }) => {
    await products.create({ name: 'Keep Me', ...valid });
    await openAdmin(page, 'Products');
    await row(page, /Keep Me/).getByRole('button', { name: 'Edit' }).click();
    await form.name(page).fill('');
    await page.getByRole('button', { name: 'Save Changes' }).click();
    await expect(page.getByText('Name is required')).toBeVisible();
    await fillProductForm(page, { name: 'Keep Me', description: '' });
    await page.getByRole('button', { name: 'Save Changes' }).click();
    await expect(page.getByText('"description" must be a non-empty string')).toBeVisible();
  });

  test('cancel leaves the product untouched', async ({ page, products }) => {
    const p = await products.create({ name: 'Untouched', ...valid });
    await openAdmin(page, 'Products');
    await row(page, /Untouched/).getByRole('button', { name: 'Edit' }).click();
    await form.name(page).fill('Changed');
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(row(page, /Untouched/)).toBeVisible();
    expect((await products.list()).find((x) => x.id === p.id)!.name).toBe('Untouched');
  });

  test('editing a product deleted elsewhere shows "Product not found"', async ({ page, api, products }) => {
    const p = await products.create({ name: 'Ghosted', ...valid });
    await openAdmin(page, 'Products');
    await api.delete(`/api/products/${p.id}`);
    await row(page, /Ghosted/).getByRole('button', { name: 'Edit' }).click();
    await page.getByRole('button', { name: 'Save Changes' }).click();
    await expect(page.getByText('Product not found')).toBeVisible();
  });
});

test.describe('Admin – delete', () => {
  test('confirmation names the product; confirming deletes it everywhere', async ({ page, api, products }) => {
    const p = await products.create({ name: 'Doomed', ...valid });
    await products.create({ name: 'Survivor', ...valid });
    await openAdmin(page, 'Products');
    await row(page, /Doomed/).getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByRole('heading', { name: 'Delete Product' })).toBeVisible();
    await expect(page.getByText('"Doomed"')).toBeVisible();
    await page.getByRole('button', { name: 'Delete', exact: true }).last().click();
    await expect(page.getByRole('row', { name: /Doomed/ })).toHaveCount(0);
    await expect(page.getByText('1 product', { exact: true })).toBeVisible();
    expect((await api.get(`/api/products/${p.id}`)).status()).toBe(404);
    expect((await (await api.get('/api/admin/stats')).json()).totalProducts).toBe(1);

    await openStore(page);
    await expect(catalog(page).getByRole('button', { name: /Doomed/ })).toHaveCount(0);
    await expect(catalog(page).getByRole('button', { name: /Survivor/ })).toBeVisible();
    await expect.poll(async () => (await (await api.get('/api/ai/search?q=Doomed')).json()).results.some((r: any) => r.productId === p.id)).toBe(false);
  });

  test('cancelling the confirmation keeps the product', async ({ page, products }) => {
    await products.create({ name: 'Safe', ...valid });
    await openAdmin(page, 'Products');
    await row(page, /Safe/).getByRole('button', { name: 'Delete' }).click();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('heading', { name: 'Delete Product' })).toBeHidden();
    await expect(row(page, /Safe/)).toBeVisible();
    expect(await products.count()).toBe(1);
  });

  test('delete failure shows an error banner and keeps the row', async ({ page, products }) => {
    await products.create({ name: 'Sticky', ...valid });
    await openAdmin(page, 'Products');
    await page.route('**/api/products/*', (route) => route.request().method() === 'DELETE' ? route.fulfill({ status: 500, json: { error: 'Failed to delete product' } }) : route.continue());
    await row(page, /Sticky/).getByRole('button', { name: 'Delete' }).click();
    await page.getByRole('button', { name: 'Delete', exact: true }).last().click();
    await expect(page.getByText('Failed to delete product')).toBeVisible();
    await expect(row(page, /Sticky/)).toBeVisible();
  });
});

test.describe('Admin – row actions on touch devices', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test('Edit/Delete are visible without hover and reachable inside the table', async ({ page, products }) => {
    await products.create({ name: 'Touchy', ...valid });
    await openAdmin(page, 'Products');
    const edit = row(page, /Touchy/).getByRole('button', { name: 'Edit' });
    await edit.scrollIntoViewIfNeeded();
    await expect(edit).toHaveCSS('opacity', '1');
    const scroller = page.locator('div.overflow-x-auto').filter({ has: page.getByRole('table') });
    const canScroll = await scroller.evaluate((el) => el.scrollWidth > el.clientWidth);
    expect(canScroll || (await edit.boundingBox())!.x + 60 < 390).toBe(true);
  });
});
