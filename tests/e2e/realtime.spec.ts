import { expect, test } from '@playwright/test';
import { apiLogin, findFreeLocation, loadViaApi, uniquePalletNumber, unloadIfPresent } from './helpers/api';
import { cell, uiLogin } from './helpers/ui';

// The brief requires changes from another session to appear within five seconds.
const PROPAGATION_LIMIT_MS = 5000;

test('changes made in another session appear on the map within 5 seconds', async ({ browser }) => {
  const technicianApi = await apiLogin('technician');
  const location = await findFreeLocation(technicianApi);
  const palletNumber = uniquePalletNumber();

  // Two independent browser sessions.
  const technicianContext = await browser.newContext();
  const auditorContext = await browser.newContext();
  try {
    const technicianPage = await technicianContext.newPage();
    const auditorPage = await auditorContext.newPage();
    await uiLogin(technicianPage, 'technician');
    await uiLogin(auditorPage, 'auditor');
    await expect(cell(auditorPage, location)).toHaveAttribute('data-state', 'free');

    await loadViaApi(technicianApi, palletNumber, location);

    // The clock starts once the API call has returned.
    await expect(async () => {
      await expect(cell(auditorPage, location)).toHaveAttribute('data-state', 'occupied', { timeout: 0 });
      await expect(cell(auditorPage, location)).toContainText(palletNumber, { timeout: 0 });
    }).toPass({ timeout: PROPAGATION_LIMIT_MS });
    await expect(cell(technicianPage, location)).toHaveAttribute('data-state', 'occupied', {
      timeout: PROPAGATION_LIMIT_MS,
    });

    // And the reverse: an unload elsewhere frees the cell for the auditor.
    await unloadIfPresent(technicianApi, location, palletNumber);
    await expect(async () => {
      await expect(cell(auditorPage, location)).toHaveAttribute('data-state', 'free', { timeout: 0 });
    }).toPass({ timeout: PROPAGATION_LIMIT_MS });
  } finally {
    await unloadIfPresent(technicianApi, location, palletNumber);
    await technicianApi.dispose();
    await technicianContext.close();
    await auditorContext.close();
  }
});
