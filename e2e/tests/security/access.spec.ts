import { test, expect } from '../../fixtures';
import { primaryNav, adminNav } from '../../fixtures/pages';

// The app has no authentication or authorization at all (see docs/TEST_REPORT.md, BUG-AUTH).
test.describe('Known gap: protected admin UI', () => {
  test.fail('direct visit to the back office requires login (anonymous user must not see admin)', async ({ page }) => {
    await page.goto('/');
    await primaryNav(page).getByRole('button', { name: 'Back office' }).click();
    await expect(adminNav(page)).toBeHidden({ timeout: 2000 });
  });

  test.fail('expired / invalid session is rejected by the API used by the admin UI', async ({ page }) => {
    let status = 0;
    await page.route('**/api/admin/stats', async (route) => {
      const res = await route.fetch({ headers: { ...route.request().headers(), authorization: 'Bearer expired' } });
      status = res.status();
      await route.fulfill({ response: res });
    });
    await page.goto('/');
    await primaryNav(page).getByRole('button', { name: 'Back office' }).click();
    await expect.poll(() => status).not.toBe(0);
    expect([401, 403]).toContain(status);
  });

  test('anonymous storefront chat does not require credentials (intended)', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('textbox', { name: 'Message' })).toBeEnabled();
  });
});
