import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import InventoryIcon from '@mui/icons-material/Inventory2';
import SwapVertIcon from '@mui/icons-material/SwapVert';
import type { SvgIconProps } from '@mui/material';
import type { CellState } from './cellState';

/** Icon per cell state, so the map never relies on colour alone. */
export function StateIcon({ state, ...props }: { state: CellState } & SvgIconProps) {
  if (state === 'transfer') return <SwapVertIcon {...props} />;
  if (state === 'occupied') return <InventoryIcon {...props} />;
  return <CheckCircleOutlineIcon {...props} />;
}
