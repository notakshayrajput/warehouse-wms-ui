// Response shapes mirroring SPEC.md "Shapes".

export type Role = 'ADMIN' | 'AUDITOR' | 'TECHNICIAN';
export const ROLES: Role[] = ['ADMIN', 'AUDITOR', 'TECHNICIAN'];

export interface User {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  role: Role;
  is_active: boolean;
  last_login: string | null;
  date_joined: string;
}

export type PalletStatus = 'IN_STOCK' | 'UNLOADED';
export type PalletStatusFilter = PalletStatus | 'ALL';

export interface Pallet {
  id: number;
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  status: PalletStatus;
  location: string | null;
  stored_location: string;
  loaded_at: string;
  loaded_by: string | null;
  unloaded_at: string | null;
  unloaded_by: string | null;
}

export interface Location {
  code: string;
  column: string;
  row: number;
  is_transfer_point: boolean;
  occupied: boolean;
  pallet: Pallet | null;
}

export type MovementType = 'LOAD' | 'UNLOAD';

export interface Movement {
  id: number;
  movement_type: MovementType;
  pallet_id: number;
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  location: string;
  performed_by: string | null;
  created_at: string;
}

export type ShuttleStatus = 'IDLE' | 'BUSY' | 'CHARGING' | 'ERROR' | 'OFFLINE';

export interface Shuttle {
  identifier: string;
  status: ShuttleStatus;
  battery_percent: number;
  updated_at: string;
}

export interface DashboardSummary {
  total_storage: number;
  occupied: number;
  free: number;
  occupancy_percent: number;
  total_quantity: number;
  distinct_products: number;
  loads_today: number;
  unloads_today: number;
  oldest_pallet: Pallet | null;
}

export interface HistoryDay {
  date: string;
  occupied: number;
  free: number;
  loads: number;
  unloads: number;
}

export interface DashboardHistory {
  days: HistoryDay[];
  definition: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

// Request payloads

export interface LoadRequest {
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  location: string;
}

export interface CreateUserRequest {
  username: string;
  password: string;
  role: Role;
  first_name?: string;
  last_name?: string;
}

export interface UpdateUserRequest {
  role?: Role;
  is_active?: boolean;
  first_name?: string;
  last_name?: string;
}
