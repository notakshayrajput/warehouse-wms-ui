import { expect, test } from '@playwright/test';
import { allCells, uiLogin } from './helpers/ui';

test.use({ viewport: { width: 375, height: 812 } });

test('map is usable on a phone-sized screen without horizontal scrolling', async ({ page }) => {
  await uiLogin(page, 'technician');

  const cells = allCells(page);
  await expect(cells).toHaveCount(25);
  await expect(page.getByTestId('cell-A1')).toBeVisible();
  // E5 may sit below the fold; it must be reachable by vertical scrolling.
  await page.getByTestId('cell-E5').scrollIntoViewIfNeeded();
  await expect(page.getByTestId('cell-E5')).toBeVisible();
  await expect(page.getByTestId('map-legend')).toBeVisible();

  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);

  // Every cell fits inside the viewport horizontally.
  for (const box of await cells.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()))) {
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(375);
  }

  // Navigation collapses into a drawer opened from the app bar.
  await page.getByTestId('nav-toggle').click();
  await page.getByTestId('nav-shuttle').click();
  await expect(page.getByTestId('shuttle-battery')).toBeVisible();
});
