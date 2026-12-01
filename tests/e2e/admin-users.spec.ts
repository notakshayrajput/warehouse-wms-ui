import { randomBytes } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { apiAnonymous, apiLogin } from './helpers/api';
import { uiLogin } from './helpers/ui';

test('admin creates a technician who can log in, then deactivates them and login fails', async ({ page, browser }) => {
  const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  // Random password unrelated to the username (the API runs Django's similarity validator).
  const newUser = { username: `e2e_tech_${suffix}`, password: `Pw-${randomBytes(9).toString('hex')}` };
  const admin = await apiLogin('admin');
  const userContext = await browser.newContext();

  try {
    // Admin creates the user through the UI.
    await uiLogin(page, 'admin');
    await page.getByTestId('nav-users').click();
    await page.getByTestId('user-create-button').click();
    await page.getByTestId('user-username').fill(newUser.username);
    await page.getByTestId('user-password').fill(newUser.password);
    await page.getByTestId('user-role').selectOption('TECHNICIAN');
    await page.getByTestId('user-submit').click();

    await expect(page.getByTestId('toast')).toContainText(`User ${newUser.username} created`);
    const row = page.getByTestId(`user-row-${newUser.username}`);
    await expect(row).toBeVisible();
    await expect(page.getByTestId(`user-role-select-${newUser.username}`)).toHaveValue('TECHNICIAN');
    await expect(page.getByTestId(`user-status-${newUser.username}`)).toHaveText('Active');

    // The new user can log in (separate browser session) and gets technician controls.
    const userPage = await userContext.newPage();
    await uiLogin(userPage, newUser);
    await expect(userPage.getByTestId('current-user')).toContainText('TECHNICIAN');
    await expect(userPage.getByTestId('load-button')).toBeVisible();

    // Admin deactivates the user, with confirmation.
    await page.getByTestId(`user-deactivate-${newUser.username}`).click();
    await page.getByTestId('confirm-action').click();
    await expect(page.getByTestId(`user-status-${newUser.username}`)).toHaveText('Deactivated');

    // Logging in again is rejected, by the UI and by the API.
    const loginPage = await userContext.newPage();
    await loginPage.goto('/login');
    await loginPage.evaluate(() => localStorage.clear());
    await loginPage.goto('/login');
    await loginPage.getByTestId('login-username').fill(newUser.username);
    await loginPage.getByTestId('login-password').fill(newUser.password);
    await loginPage.getByTestId('login-submit').click();
    await expect(loginPage.getByTestId('login-error')).toBeVisible();

    const anon = await apiAnonymous();
    const apiLoginAttempt = await anon.post('/api/auth/login/', { data: newUser });
    expect(apiLoginAttempt.status()).toBe(400);
    await anon.dispose();
  } finally {
    // Cleanup: make sure the throwaway account cannot be used (soft delete is idempotent).
    const users = (await (await admin.ctx.get('/api/users/')).json()) as Array<{ id: number; username: string; is_active: boolean }>;
    const created = users.find((u) => u.username === newUser.username);
    if (created?.is_active) await admin.ctx.delete(`/api/users/${created.id}/`);
    await admin.dispose();
    await userContext.close();
  }
});
