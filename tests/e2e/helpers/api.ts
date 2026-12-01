// Direct API access for test setup, cleanup and server-side assertions.
import { expect, request, type APIRequestContext } from '@playwright/test';
import { API_BASE_URL, credentials, type Credentials, type DemoRole } from './env';

export interface ApiLocation {
  code: string;
  is_transfer_point: boolean;
  occupied: boolean;
  pallet: ApiPallet | null;
}

export interface ApiPallet {
  id: number;
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  status: 'IN_STOCK' | 'UNLOADED';
  location: string | null;
  stored_location: string;
}

export interface ApiClient {
  ctx: APIRequestContext;
  token: string;
  dispose: () => Promise<void>;
}

/** Log in through the API and return a request context that sends the token on every call. */
export async function apiLogin(who: DemoRole | Credentials): Promise<ApiClient> {
  const creds = typeof who === 'string' ? credentials(who) : who;
  const anon = await request.newContext({ baseURL: API_BASE_URL });
  const response = await anon.post('/api/auth/login/', { data: creds });
  expect(response.status(), `API login for ${creds.username} should succeed`).toBe(200);
  const { token } = (await response.json()) as { token: string };
  await anon.dispose();

  const ctx = await request.newContext({
    baseURL: API_BASE_URL,
    extraHTTPHeaders: { Authorization: `Token ${token}` },
  });
  return { ctx, token, dispose: () => ctx.dispose() };
}

/** Unauthenticated request context (e.g. to check that a login is rejected). */
export async function apiAnonymous(): Promise<APIRequestContext> {
  return request.newContext({ baseURL: API_BASE_URL });
}

export async function getLocations(api: ApiClient): Promise<ApiLocation[]> {
  const response = await api.ctx.get('/api/locations/');
  expect(response.status()).toBe(200);
  return (await response.json()) as ApiLocation[];
}

export async function getLocation(api: ApiClient, code: string): Promise<ApiLocation> {
  const location = (await getLocations(api)).find((l) => l.code === code);
  if (!location) throw new Error(`Location ${code} not returned by the API.`);
  return location;
}

/** Pick free storage locations (never A1). Throws if the warehouse is too full to run the test. */
export async function findFreeLocations(api: ApiClient, count = 1): Promise<string[]> {
  const free = (await getLocations(api)).filter((l) => !l.is_transfer_point && !l.occupied).map((l) => l.code);
  if (free.length < count) throw new Error(`Need ${count} free storage location(s) but only ${free.length} are free.`);
  return free.slice(0, count);
}

export async function findFreeLocation(api: ApiClient): Promise<string> {
  const [code] = await findFreeLocations(api, 1);
  return code;
}

let counter = 0;
/** Unique per run and per call; fits the 32-char pallet number limit. */
export function uniquePalletNumber(): string {
  counter += 1;
  return `E2E-${Date.now()}-${counter}`;
}

export function palletPayload(palletNumber: string, location: string) {
  return {
    pallet_number: palletNumber,
    barcode: `BC-${palletNumber}`,
    product_name: 'E2E Test Widgets',
    quantity: 12,
    location,
  };
}

export async function loadViaApi(api: ApiClient, palletNumber: string, location: string): Promise<ApiPallet> {
  const response = await api.ctx.post('/api/operations/load/', { data: palletPayload(palletNumber, location) });
  expect(response.status(), `API load of ${palletNumber} into ${location}`).toBe(201);
  return (await response.json()) as ApiPallet;
}

/**
 * Cleanup: unload `location` only if it still holds the pallet this test created,
 * so we never remove someone else's stock.
 */
export async function unloadIfPresent(api: ApiClient, location: string, palletNumber: string): Promise<void> {
  const current = await getLocation(api, location);
  if (current.occupied && current.pallet?.pallet_number === palletNumber.toUpperCase()) {
    const response = await api.ctx.post('/api/operations/unload/', { data: { location } });
    expect(response.status(), `cleanup unload of ${location}`).toBe(200);
  }
}

/** Find a pallet record by its number (any status), newest first. */
export async function findPallets(api: ApiClient, palletNumber: string, status = 'ALL'): Promise<ApiPallet[]> {
  const response = await api.ctx.get('/api/pallets/', { params: { status, search: palletNumber } });
  expect(response.status()).toBe(200);
  const pallets = (await response.json()) as ApiPallet[];
  return pallets.filter((p) => p.pallet_number === palletNumber.toUpperCase());
}
