import { expect, test } from '@playwright/test';
import {
  apiLogin,
  findFreeLocation,
  findPallets,
  getLocation,
  uniquePalletNumber,
  unloadIfPresent,
  type ApiClient,
} from './helpers/api';
import { cell, fillLoadForm, uiLogin } from './helpers/ui';

test.describe('load and unload workflow (technician)', () => {
  let api: ApiClient;
  let location: string;
  let palletNumber: string;

  test.beforeEach(async () => {
    api = await apiLogin('technician');
    location = await findFreeLocation(api);
    palletNumber = uniquePalletNumber();
  });

  test.afterEach(async () => {
    await unloadIfPresent(api, location, palletNumber);
    await api.dispose();
  });

  test('loads a pallet into a free cell, shows details, then unloads it back to A1', async ({ page }) => {
    await uiLogin(page, 'technician');
    const target = cell(page, location);
    await expect(target).toHaveAttribute('data-state', 'free');
    await expect(target).toContainText('Free');

    // Clicking a free cell opens the load dialog prefilled with that location.
    await target.click();
    await expect(page.getByTestId('load-location')).toHaveValue(location);
    await fillLoadForm(page, {
      palletNumber,
      barcode: `BC-${palletNumber}`,
      product: 'E2E Test Widgets',
      quantity: '25',
    });
    await page.getByTestId('load-submit').click();

    await expect(page.getByTestId('toast')).toContainText(`Pallet ${palletNumber} loaded into ${location}`);
    await expect(target).toHaveAttribute('data-state', 'occupied');
    await expect(target).toContainText('Occupied');
    await expect(target).toContainText(palletNumber);

    // Server state agrees with the UI.
    const loaded = await getLocation(api, location);
    expect(loaded.occupied).toBe(true);
    expect(loaded.pallet).toMatchObject({
      pallet_number: palletNumber,
      barcode: `BC-${palletNumber}`,
      product_name: 'E2E Test Widgets',
      quantity: 25,
      status: 'IN_STOCK',
      location,
    });

    // Details dialog, then unload with confirmation.
    await target.click();
    const details = page.getByTestId('pallet-details');
    await expect(details).toContainText(palletNumber);
    await expect(details).toContainText('E2E Test Widgets');
    await page.getByTestId('unload-button').click();
    await page.getByTestId('unload-confirm').click();

    await expect(page.getByTestId('toast')).toContainText(`Pallet ${palletNumber} unloaded to A1`);
    await expect(target).toHaveAttribute('data-state', 'free');
    await expect(target).not.toContainText(palletNumber);

    const [pallet] = await findPallets(api, palletNumber);
    expect(pallet.status).toBe('UNLOADED');
    expect(pallet.location).toBeNull();
    expect(pallet.stored_location).toBe(location);
    expect((await getLocation(api, location)).occupied).toBe(false);
  });
});
