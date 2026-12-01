import { expect, test } from '@playwright/test';
import {
  apiLogin,
  findFreeLocations,
  loadViaApi,
  palletPayload,
  uniquePalletNumber,
  unloadIfPresent,
} from './helpers/api';
import { cell, uiLogin } from './helpers/ui';

test.describe('role-based access', () => {
  test('auditor can inspect pallets but has no load or unload controls', async ({ page }) => {
    const technician = await apiLogin('technician');
    const [occupiedCode, freeCode] = await findFreeLocations(technician, 2);
    const palletNumber = uniquePalletNumber();
    try {
      await loadViaApi(technician, palletNumber, occupiedCode);

      await uiLogin(page, 'auditor');
      await expect(cell(page, occupiedCode)).toHaveAttribute('data-state', 'occupied');
      await expect(page.getByTestId('load-button')).toHaveCount(0);

      // Details are visible, unload is not.
      await cell(page, occupiedCode).click();
      await expect(page.getByTestId('pallet-details')).toContainText(palletNumber);
      await expect(page.getByTestId('unload-button')).toHaveCount(0);
      await page.keyboard.press('Escape');

      // A free cell is not actionable for an auditor.
      await expect(cell(page, freeCode)).toBeDisabled();
      await expect(page.getByTestId('load-dialog')).toHaveCount(0);
    } finally {
      await unloadIfPresent(technician, occupiedCode, palletNumber);
      await technician.dispose();
    }
  });

  test('auditor is rejected by the API for load and unload', async () => {
    const auditor = await apiLogin('auditor');
    const technician = await apiLogin('technician');
    try {
      const [location] = await findFreeLocations(technician, 1);
      const load = await auditor.ctx.post('/api/operations/load/', {
        data: palletPayload(uniquePalletNumber(), location),
      });
      expect(load.status()).toBe(403);

      const unload = await auditor.ctx.post('/api/operations/unload/', { data: { location } });
      expect(unload.status()).toBe(403);
    } finally {
      await auditor.dispose();
      await technician.dispose();
    }
  });

  test('technician cannot open the users or dashboard pages, in the UI or the API', async ({ page }) => {
    await uiLogin(page, 'technician');
    await expect(page.getByTestId('nav-users')).toHaveCount(0);
    await expect(page.getByTestId('nav-dashboard')).toHaveCount(0);
    await expect(page.getByTestId('load-button')).toBeVisible();

    for (const path of ['/users', '/dashboard']) {
      await page.goto(path);
      await expect(page.getByTestId('not-authorized')).toContainText('Not authorized');
    }

    const technician = await apiLogin('technician');
    try {
      expect((await technician.ctx.get('/api/users/')).status()).toBe(403);
      expect((await technician.ctx.get('/api/dashboard/summary/')).status()).toBe(403);
      expect((await technician.ctx.get('/api/dashboard/history/')).status()).toBe(403);
    } finally {
      await technician.dispose();
    }
  });

  test('admin can reach every page', async ({ page }) => {
    await uiLogin(page, 'admin');
    await expect(page.getByTestId('load-button')).toBeVisible();

    await page.getByTestId('nav-dashboard').click();
    await expect(page.getByTestId('history-chart')).toBeVisible();

    await page.getByTestId('nav-users').click();
    await expect(page.getByTestId('user-create-button')).toBeVisible();

    await page.getByTestId('nav-shuttle').click();
    await expect(page.getByTestId('shuttle-identifier')).not.toBeEmpty();
    await expect(page.getByTestId('shuttle-battery')).toContainText('%');

    await page.getByTestId('nav-pallets').click();
    await expect(page.getByRole('heading', { name: 'Pallets & movements' })).toBeVisible();
    await expect(page.getByTestId('not-authorized')).toHaveCount(0);
  });
});
