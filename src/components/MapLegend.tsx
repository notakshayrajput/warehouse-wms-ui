import { Box, Stack, Typography } from '@mui/material';
import { stateColors } from '../theme';
import { CELL_STATE_LABEL, type CellState } from './cellState';
import { StateIcon } from './StateIcon';

const DESCRIPTIONS: Record<CellState, string> = {
  free: 'storage location available',
  occupied: 'holds one pallet (select for details)',
  transfer: 'A1, where pallets enter and leave',
};

const STATES: CellState[] = ['free', 'occupied', 'transfer'];

export function MapLegend() {
  return (
    <Stack
      component="ul"
      data-testid="map-legend"
      aria-label="Map legend"
      direction={{ xs: 'column', sm: 'row' }}
      spacing={{ xs: 0.75, sm: 2 }}
      sx={{ listStyle: 'none', p: 0, m: 0 }}
    >
      {STATES.map((state) => (
        <Stack component="li" key={state} direction="row" spacing={1} alignItems="center">
          <Box
            sx={{
              width: 24,
              height: 24,
              flexShrink: 0,
              display: 'grid',
              placeItems: 'center',
              borderRadius: 1,
              border: '2px solid',
              borderStyle: state === 'transfer' ? 'dashed' : 'solid',
              borderColor: stateColors[state].border,
              bgcolor: stateColors[state].bg,
              color: stateColors[state].main,
            }}
          >
            <StateIcon state={state} sx={{ fontSize: 16 }} aria-hidden />
          </Box>
          <Typography variant="body2">
            <strong>{CELL_STATE_LABEL[state]}</strong> — {DESCRIPTIONS[state]}
          </Typography>
        </Stack>
      ))}
    </Stack>
  );
}
