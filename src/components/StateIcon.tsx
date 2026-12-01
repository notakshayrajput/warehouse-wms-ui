import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import InventoryIcon from '@mui/icons-material/Inventory2';
import PrecisionManufacturingIcon from '@mui/icons-material/PrecisionManufacturing';
import type { SvgIconProps } from '@mui/material';
import type { CellState } from './cellState';

/** Icon per bay state, so the map never relies on colour alone. */
export function StateIcon({ state, ...props }: { state: CellState } & SvgIconProps) {
  if (state === 'transfer') return <PrecisionManufacturingIcon {...props} />;
  if (state === 'occupied') return <InventoryIcon {...props} />;
  return <CheckCircleOutlineIcon {...props} />;
}
