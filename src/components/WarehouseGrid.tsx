import { Box } from '@mui/material';
import type { Location } from '../api/types';
import { GridCell } from './GridCell';

interface WarehouseGridProps {
  locations: Location[];
  canOperate: boolean;
  onSelect: (location: Location) => void;
}

const COLUMNS = ['A', 'B', 'C', 'D', 'E'];

/** 5x5 floor plan: row 1 at the top, column A at the left (independent of API ordering). */
export function WarehouseGrid({ locations, canOperate, onSelect }: WarehouseGridProps) {
  const sorted = [...locations].sort((a, b) => a.row - b.row || COLUMNS.indexOf(a.column) - COLUMNS.indexOf(b.column));

  return (
    <Box
      role="group"
      aria-label="Warehouse floor map"
      data-testid="warehouse-grid"
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
        gap: { xs: 0.5, sm: 1 },
        width: '100%',
        maxWidth: 640,
      }}
    >
      {sorted.map((location) => {
        const interactive = !location.is_transfer_point && (location.occupied || canOperate);
        return <GridCell key={location.code} location={location} interactive={interactive} onSelect={onSelect} />;
      })}
    </Box>
  );
}
