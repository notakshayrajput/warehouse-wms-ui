import { expect, test } from '@playwright/test';
import { credentials, ROLE_LABEL, type DemoRole } from './helpers/env';
import { uiLogin } from './helpers/ui';

const ROLES: DemoRole[] = ['admin', 'auditor', 'technician'];

test.describe('authentication', () => {
  for (const role of ROLES) {
    test(`${role} can log in and sees their username and role`, async ({ page }) => {
      const creds = await uiLogin(page, role);
      const userBadge = page.getByTestId('current-user');
      await expect(userBadge).toContainText(creds.username);
      await expect(userBadge).toContainText(ROLE_LABEL[role]);
      // Lands on the map, which every role can see.
      await expect(page).toHaveURL(/\/$/);
      await expect(page.getByTestId('cell-A1')).toHaveAttribute('data-state', 'transfer');
    });
  }

  test('wrong password shows an error and stays on the login page', async ({ page }) => {
    const { username } = credentials('technician');
    await page.goto('/login');
    await page.getByTestId('login-username').fill(username);
    await page.getByTestId('login-password').fill('definitely-not-the-password');
    await page.getByTestId('login-submit').click();

    await expect(page.getByTestId('login-error')).toContainText(/invalid username or password/i);
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByTestId('current-user')).toHaveCount(0);
  });

  test('logout returns to login and protected pages require logging in again', async ({ page }) => {
    await uiLogin(page, 'technician');
    await page.getByTestId('logout').click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByTestId('login-username')).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('wms_token'))).toBeNull();

    // Visiting the map directly now redirects back to login.
    await page.goto('/');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('a reload while the API is unreachable keeps the session and offers a retry', async ({ page }) => {
    const creds = await uiLogin(page, 'technician');

    // Simulate a network failure (e.g. a sleeping free-tier API) for the session check only.
    await page.route('**/api/auth/me/', (route) => route.abort('connectionrefused'));
    await page.reload();
    await expect(page.getByTestId('session-restore-error')).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('wms_token'))).not.toBeNull();

    await page.unroute('**/api/auth/me/');
    await page.getByRole('button', { name: 'Retry' }).click();
    await expect(page.getByTestId('current-user')).toContainText(creds.username);
  });
});
