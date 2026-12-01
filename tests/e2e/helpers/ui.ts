// UI helpers shared by the specs.
import { expect, type Locator, type Page } from '@playwright/test';
import { credentials, type Credentials, type DemoRole } from './env';

/** Log in through the real login form and wait until the app shell shows the user. */
export async function uiLogin(page: Page, who: DemoRole | Credentials): Promise<Credentials> {
  const creds = typeof who === 'string' ? credentials(who) : who;
  await page.goto('/login');
  await page.getByTestId('login-username').fill(creds.username);
  await page.getByTestId('login-password').fill(creds.password);
  await page.getByTestId('login-submit').click();
  await expect(page.getByTestId('current-user')).toContainText(creds.username);
  return creds;
}

export function cell(page: Page, code: string): Locator {
  return page.getByTestId(`cell-${code}`);
}

/** Every map cell (exactly 25 expected). */
export function allCells(page: Page): Locator {
  return page.locator('[data-testid^="cell-"]');
}

export interface LoadFormValues {
  palletNumber: string;
  barcode: string;
  product: string;
  quantity: string;
  location?: string;
}

/** Fill the load dialog (it must already be open). */
export async function fillLoadForm(page: Page, values: LoadFormValues): Promise<void> {
  await page.getByTestId('load-pallet-number').fill(values.palletNumber);
  await page.getByTestId('load-barcode').fill(values.barcode);
  await page.getByTestId('load-product').fill(values.product);
  await page.getByTestId('load-quantity').fill(values.quantity);
  if (values.location) await page.getByTestId('load-location').selectOption(values.location);
}
