import type { Location } from '../api/types';

export type CellState = 'free' | 'occupied' | 'transfer';

export function getCellState(location: Location): CellState {
  if (location.is_transfer_point) return 'transfer';
  return location.occupied ? 'occupied' : 'free';
}

export const CELL_STATE_LABEL: Record<CellState, string> = {
  free: 'Free',
  occupied: 'Occupied',
  transfer: 'Transfer point',
};
