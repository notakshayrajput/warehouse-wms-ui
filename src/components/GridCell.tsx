import { ButtonBase, Typography } from '@mui/material';
import type { Location } from '../api/types';
import { stateColors } from '../theme';
import { CELL_STATE_LABEL, getCellState } from './cellState';
import { StateIcon } from './StateIcon';

interface GridCellProps {
  location: Location;
  /** Whether clicking does anything for this user (occupied = details, free = load for operators). */
  interactive: boolean;
  onSelect: (location: Location) => void;
}

export function GridCell({ location, interactive, onSelect }: GridCellProps) {
  const state = getCellState(location);
  const colors = stateColors[state];
  const palletNumber = location.pallet?.pallet_number;
  const stateLabel = CELL_STATE_LABEL[state];
  const ariaLabel = `${location.code}: ${stateLabel}${palletNumber ? `, pallet ${palletNumber}` : ''}`;

  return (
    <ButtonBase
      data-testid={`cell-${location.code}`}
      data-state={state}
      aria-label={ariaLabel}
      disabled={!interactive}
      onClick={() => onSelect(location)}
      sx={{
        aspectRatio: '1 / 1',
        width: '100%',
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: { xs: 0, sm: 0.25 },
        p: { xs: 0.25, sm: 1 },
        borderRadius: 1.5,
        border: '2px solid',
        borderStyle: state === 'transfer' ? 'dashed' : 'solid',
        borderColor: colors.border,
        bgcolor: colors.bg,
        color: colors.main,
        overflow: 'hidden',
        textAlign: 'center',
        transition: 'transform 120ms, box-shadow 120ms',
        '&.Mui-disabled': { color: colors.main, cursor: 'default' },
        '&:hover': interactive ? { boxShadow: 3, transform: 'translateY(-1px)' } : undefined,
        '&.Mui-focusVisible': { outline: '3px solid', outlineColor: 'primary.main', outlineOffset: 2 },
      }}
    >
      <Typography component="span" sx={{ fontWeight: 700, fontSize: { xs: '0.8rem', sm: '1.1rem' }, lineHeight: 1.1 }}>
        {location.code}
      </Typography>
      <StateIcon state={state} sx={{ fontSize: { xs: 16, sm: 24 } }} aria-hidden />
      <Typography
        component="span"
        sx={{ fontSize: { xs: '0.6rem', sm: '0.75rem' }, fontWeight: 600, lineHeight: 1.1, maxWidth: '100%' }}
      >
        {stateLabel}
      </Typography>
      {palletNumber && (
        <Typography
          component="span"
          noWrap
          title={palletNumber}
          sx={{ fontSize: { xs: '0.55rem', sm: '0.7rem' }, color: 'text.primary', maxWidth: '100%', lineHeight: 1.2 }}
        >
          {palletNumber}
        </Typography>
      )}
    </ButtonBase>
  );
}
