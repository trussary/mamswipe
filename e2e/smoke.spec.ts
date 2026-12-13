import { expect, test } from '@playwright/test';

test.describe('Core routes smoke', { tag: '@smoke' }, () => {
  test('home feed renders without runtime errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.locator('body')).toBeVisible();
    await expect(page.locator('body')).not.toBeEmpty();
    expect(errors).toEqual([]);
  });

  test('zalo mini app entry renders room actions', async ({ page }) => {
    await page.goto('/zalo');
    await expect(page.getByRole('heading', { name: /MămSwipe/i })).toBeVisible();
  });

  test('admin studio renders overview', async ({ page }) => {
    await page.goto('/admin');
    await expect(page.locator('body')).toContainText(/MămSwipe|Quản/i);
  });
});
