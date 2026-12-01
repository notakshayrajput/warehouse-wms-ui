import { Box, Stack, Typography } from '@mui/material';
import { hazardStripes, stateColors } from '../theme';
import type { CellState } from './cellState';
import { StateIcon } from './StateIcon';

const ITEMS: Array<{ state: CellState; label: string }> = [
  { state: 'free', label: 'Free bay' },
  { state: 'occupied', label: 'Occupied bay' },
  { state: 'transfer', label: 'Transfer point A1' },
];

export function MapLegend() {
  return (
    <Stack
      component="ul"
      data-testid="map-legend"
      aria-label="Map legend"
      direction="row"
      flexWrap="wrap"
      useFlexGap
      columnGap={3}
      rowGap={1}
      sx={{ listStyle: 'none', p: 0, m: 0 }}
    >
      {ITEMS.map(({ state, label }) => (
        <Stack component="li" key={state} direction="row" spacing={1} alignItems="center">
          <Box
            sx={{
              width: 20,
              height: 20,
              flexShrink: 0,
              display: 'grid',
              placeItems: 'center',
              borderRadius: '4px',
              border: '2px solid',
              borderStyle: state === 'free' ? 'dashed' : 'solid',
              borderLeftWidth: state === 'occupied' ? 4 : 2,
              borderColor: stateColors[state].border,
              background: state === 'transfer' ? hazardStripes : stateColors[state].bg,
              color: stateColors[state].main,
            }}
          >
            {state !== 'transfer' && <StateIcon state={state} sx={{ fontSize: 12 }} aria-hidden />}
          </Box>
          <Typography variant="body2">{label}</Typography>
        </Stack>
      ))}
    </Stack>
  );
}
