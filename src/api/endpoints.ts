// Typed wrappers around every API endpoint in SPEC.md.
import { http } from './client';
import type {
  CreateUserRequest,
  DashboardHistory,
  DashboardSummary,
  LoadRequest,
  Location,
  LoginResponse,
  Movement,
  Pallet,
  PalletStatusFilter,
  Shuttle,
  UpdateUserRequest,
  User,
} from './types';

// Auth
export async function login(username: string, password: string): Promise<LoginResponse> {
  const { data } = await http.post<LoginResponse>('/api/auth/login/', { username, password });
  return data;
}

export async function logout(): Promise<void> {
  await http.post('/api/auth/logout/');
}

export async function fetchMe(): Promise<User> {
  const { data } = await http.get<User>('/api/auth/me/');
  return data;
}

// Warehouse
export async function fetchLocations(): Promise<Location[]> {
  const { data } = await http.get<Location[]>('/api/locations/');
  return data;
}

export async function fetchPallets(status: PalletStatusFilter = 'IN_STOCK', search = ''): Promise<Pallet[]> {
  const params: Record<string, string> = { status };
  if (search.trim()) params.search = search.trim();
  const { data } = await http.get<Pallet[]>('/api/pallets/', { params });
  return data;
}

export async function loadPallet(payload: LoadRequest): Promise<Pallet> {
  const { data } = await http.post<Pallet>('/api/operations/load/', payload);
  return data;
}

export async function unloadPallet(location: string): Promise<Pallet> {
  const { data } = await http.post<Pallet>('/api/operations/unload/', { location });
  return data;
}

export async function fetchMovements(limit = 50): Promise<Movement[]> {
  const { data } = await http.get<Movement[]>('/api/movements/', { params: { limit } });
  return data;
}

export async function fetchShuttle(): Promise<Shuttle> {
  const { data } = await http.get<Shuttle>('/api/shuttle/');
  return data;
}

// Dashboard
export async function fetchDashboardSummary(): Promise<DashboardSummary> {
  const { data } = await http.get<DashboardSummary>('/api/dashboard/summary/');
  return data;
}

export async function fetchDashboardHistory(days = 7): Promise<DashboardHistory> {
  const { data } = await http.get<DashboardHistory>('/api/dashboard/history/', { params: { days } });
  return data;
}

// Users (admin only)
export async function fetchUsers(): Promise<User[]> {
  const { data } = await http.get<User[]>('/api/users/');
  return data;
}

export async function createUser(payload: CreateUserRequest): Promise<User> {
  const { data } = await http.post<User>('/api/users/', payload);
  return data;
}

export async function updateUser(id: number, payload: UpdateUserRequest): Promise<User> {
  const { data } = await http.patch<User>(`/api/users/${id}/`, payload);
  return data;
}

export async function setUserPassword(id: number, password: string): Promise<void> {
  await http.post(`/api/users/${id}/set-password/`, { password });
}

/** Soft delete: the API sets is_active=false and revokes the user's tokens. */
export async function deactivateUser(id: number): Promise<void> {
  await http.delete(`/api/users/${id}/`);
}
