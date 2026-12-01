import { Fragment } from 'react';
import { Box, Skeleton } from '@mui/material';
import type { Location } from '../api/types';
import { fonts, tokens } from '../theme';
import { GridCell } from './GridCell';

interface WarehouseGridProps {
  locations: Location[];
  canOperate: boolean;
  selectedCode: string | null;
  onSelect: (location: Location) => void;
}

const COLUMNS = ['A', 'B', 'C', 'D', 'E'];
const ROWS = [1, 2, 3, 4, 5];
const RULER = { xs: 16, sm: 24 };

const frameSx = {
  display: 'grid',
  gridTemplateColumns: { xs: `${RULER.xs}px repeat(5, minmax(0, 1fr))`, sm: `${RULER.sm}px repeat(5, minmax(0, 1fr))` },
  gap: { xs: 0.5, sm: 1 },
  width: '100%',
  maxWidth: 640,
} as const;

function RulerLabel({ children, axis }: { children: string | number; axis: 'column' | 'row' }) {
  return (
    <Box
      aria-hidden
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: axis === 'column' ? 'column' : 'row',
        gap: 0.25,
        fontFamily: fonts.display,
        fontWeight: 600,
        fontSize: { xs: '0.8125rem', sm: '1rem' },
        color: tokens.muted,
        userSelect: 'none',
        // A short painted tick pointing at the bays.
        '&::after': {
          content: '""',
          display: 'block',
          bgcolor: tokens.border,
          ...(axis === 'column' ? { width: 2, height: 6 } : { width: 6, height: 2, display: { xs: 'none', sm: 'block' } }),
        },
      }}
    >
      {children}
    </Box>
  );
}

/** 5x5 floor plan with A–E / 1–5 rulers: row 1 at the top, column A at the left (independent of API ordering). */
export function WarehouseGrid({ locations, canOperate, selectedCode, onSelect }: WarehouseGridProps) {
  const byCode = new Map(locations.map((l) => [l.code, l]));

  return (
    <Box role="group" aria-label="Warehouse floor map" data-testid="warehouse-grid" sx={frameSx}>
      <Box aria-hidden />
      {COLUMNS.map((c) => (
        <RulerLabel key={c} axis="column">
          {c}
        </RulerLabel>
      ))}
      {ROWS.map((row) => (
        <Fragment key={row}>
          <RulerLabel axis="row">{row}</RulerLabel>
          {COLUMNS.map((column) => {
            const location = byCode.get(`${column}${row}`);
            if (!location) return <Box key={column} sx={{ aspectRatio: '1 / 1' }} />;
            const free = !location.is_transfer_point && !location.occupied;
            const interactive = !location.is_transfer_point && (location.occupied || canOperate);
            return (
              <GridCell
                key={location.code}
                location={location}
                interactive={interactive}
                loadable={free && canOperate}
                selected={selectedCode === location.code}
                onSelect={onSelect}
              />
            );
          })}
        </Fragment>
      ))}
    </Box>
  );
}

/** Loading placeholder with the same footprint as the map, rulers included. */
export function WarehouseGridSkeleton() {
  return (
    <Box sx={frameSx} aria-busy="true" aria-label="Loading the warehouse map">
      <Box />
      {COLUMNS.map((c) => (
        <RulerLabel key={c} axis="column">
          {c}
        </RulerLabel>
      ))}
      {ROWS.map((row) => (
        <Fragment key={row}>
          <RulerLabel axis="row">{row}</RulerLabel>
          {COLUMNS.map((c) => (
            <Skeleton key={c} variant="rounded" sx={{ width: '100%', height: 'auto', aspectRatio: '1 / 1', borderRadius: '4px' }} />
          ))}
        </Fragment>
      ))}
    </Box>
  );
}
