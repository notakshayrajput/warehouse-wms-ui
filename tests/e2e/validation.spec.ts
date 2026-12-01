import { expect, test } from '@playwright/test';
import {
  apiLogin,
  findFreeLocations,
  findPallets,
  getLocation,
  loadViaApi,
  uniquePalletNumber,
  unloadIfPresent,
  type ApiClient,
} from './helpers/api';
import { cell, fillLoadForm, uiLogin } from './helpers/ui';

test.describe('load validation and conflicts', () => {
  let api: ApiClient;
  // Every pallet a test creates, so afterEach can clean up exactly those.
  let created: Array<{ location: string; palletNumber: string }>;

  test.beforeEach(async () => {
    api = await apiLogin('technician');
    created = [];
  });

  test.afterEach(async () => {
    for (const { location, palletNumber } of created) await unloadIfPresent(api, location, palletNumber);
    await api.dispose();
  });

  test('loading into a location that became occupied shows the 409 conflict and keeps state', async ({ page }) => {
    const [location] = await findFreeLocations(api, 1);
    const occupant = uniquePalletNumber();
    const mine = uniquePalletNumber();
    created.push({ location, palletNumber: occupant }, { location, palletNumber: mine });

    await uiLogin(page, 'technician');
    await cell(page, location).click();
    await expect(page.getByTestId('load-location')).toHaveValue(location);

    // Another session fills the location while this dialog is open.
    await loadViaApi(api, occupant, location);

    await fillLoadForm(page, { palletNumber: mine, barcode: `BC-${mine}`, product: 'Late Widgets', quantity: '5' });
    await page.getByTestId('load-submit').click();

    await expect(page.getByTestId('load-error')).toContainText(`Location ${location} is already occupied`);
    await expect(page.getByTestId('toast')).toContainText(/load failed/i);
    // The map is refetched after the conflict and shows the real occupant.
    await expect(cell(page, location)).toHaveAttribute('data-state', 'occupied');
    await expect(cell(page, location)).toContainText(occupant);

    const server = await getLocation(api, location);
    expect(server.pallet?.pallet_number).toBe(occupant);
    expect(await findPallets(api, mine)).toHaveLength(0);
  });

  test('a pallet number already in stock is rejected', async ({ page }) => {
    const [first, second] = await findFreeLocations(api, 2);
    const palletNumber = uniquePalletNumber();
    created.push({ location: first, palletNumber });
    await loadViaApi(api, palletNumber, first);

    await uiLogin(page, 'technician');
    await page.getByTestId('load-button').click();
    await fillLoadForm(page, {
      palletNumber,
      barcode: `BC-OTHER-${Date.now()}`,
      product: 'Duplicate Widgets',
      quantity: '3',
      location: second,
    });
    await page.getByTestId('load-submit').click();

    await expect(page.getByTestId('load-error')).toContainText(new RegExp(`${palletNumber}.*already in stock`, 'i'));
    await expect(cell(page, second)).toHaveAttribute('data-state', 'free');
    expect((await getLocation(api, second)).occupied).toBe(false);
    expect(await findPallets(api, palletNumber, 'IN_STOCK')).toHaveLength(1);
  });

  test('quantity 0 is blocked client-side without calling the API', async ({ page }) => {
    const [location] = await findFreeLocations(api, 1);
    const palletNumber = uniquePalletNumber();
    created.push({ location, palletNumber });

    let loadRequests = 0;
    page.on('request', (req) => {
      if (req.url().includes('/api/operations/load/')) loadRequests += 1;
    });

    await uiLogin(page, 'technician');
    await cell(page, location).click();
    await fillLoadForm(page, { palletNumber, barcode: `BC-${palletNumber}`, product: 'Zero Widgets', quantity: '0' });
    await page.getByTestId('load-submit').click();

    await expect(page.getByText('Quantity must be a whole number between 1 and 100000.')).toBeVisible();
    await expect(page.getByTestId('load-dialog')).toBeVisible();
    expect(loadRequests).toBe(0);
    await expect(cell(page, location)).toHaveAttribute('data-state', 'free');
  });
});
