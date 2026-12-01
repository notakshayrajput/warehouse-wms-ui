import { useEffect, useRef, useState } from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import type { Location } from '../api/types';
import { fonts, hazardStripes, stateColors, tokens } from '../theme';
import { CELL_STATE_LABEL, getCellState, type CellState } from './cellState';
import { StateIcon } from './StateIcon';

interface GridCellProps {
  location: Location;
  /** Whether clicking does anything for this user (occupied = details, free = load for operators). */
  interactive: boolean;
  /** Free bay that this user can load into: shows the "+ Load" affordance on hover/focus. */
  loadable: boolean;
  selected: boolean;
  onSelect: (location: Location) => void;
}

const pulse = keyframes`
  0% { box-shadow: 0 0 0 0 rgba(31, 78, 140, 0.55); }
  100% { box-shadow: 0 0 0 12px rgba(31, 78, 140, 0); }
`;

/** True for 600ms after the bay's state changes (own action or polling), never on first render. */
function useStateChangePulse(state: CellState, palletNumber: string | undefined): boolean {
  const key = `${state}:${palletNumber ?? ''}`;
  const previous = useRef(key);
  const [active, setActive] = useState(false);
  useEffect(() => {
    if (previous.current === key) return undefined;
    previous.current = key;
    setActive(true);
    const timer = window.setTimeout(() => setActive(false), 600);
    return () => window.clearTimeout(timer);
  }, [key]);
  return active;
}

const smallText = { fontSize: { xs: '0.625rem', sm: '0.8125rem' }, lineHeight: 1.25, maxWidth: '100%' } as const;

export function GridCell({ location, interactive, loadable, selected, onSelect }: GridCellProps) {
  const state = getCellState(location);
  const colors = stateColors[state];
  const pallet = location.pallet;
  const palletNumber = pallet?.pallet_number;
  const stateLabel = CELL_STATE_LABEL[state];
  const ariaLabel = `${location.code}: ${stateLabel}${palletNumber ? `, pallet ${palletNumber}` : ''}`;
  const pulsing = useStateChangePulse(state, palletNumber);
  const isTransfer = state === 'transfer';

  return (
    <ButtonBase
      data-testid={`cell-${location.code}`}
      data-state={state}
      aria-label={ariaLabel}
      aria-pressed={interactive ? selected : undefined}
      disabled={!interactive}
      onClick={() => onSelect(location)}
      focusRipple
      sx={{
        position: 'relative',
        aspectRatio: '1 / 1',
        width: '100%',
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        p: { xs: 0.5, sm: 1 },
        pl: { xs: state === 'occupied' ? 0.75 : 0.5, sm: state === 'occupied' ? 1.25 : 1 },
        borderRadius: '4px',
        border: '2px solid',
        borderStyle: state === 'free' ? 'dashed' : 'solid',
        borderColor: colors.border,
        borderLeftWidth: state === 'occupied' ? { xs: 4, sm: 6 } : 2,
        background: isTransfer ? hazardStripes : colors.bg,
        color: colors.text,
        overflow: 'hidden',
        textAlign: 'left',
        transition: 'background-color 150ms, border-color 150ms',
        animation: pulsing ? `${pulse} 600ms ease-out 1` : 'none',
        outline: selected ? `3px solid ${tokens.rackingBlue}` : 'none',
        outlineOffset: 2,
        zIndex: selected ? 1 : 'auto',
        '&.Mui-disabled': { color: colors.text, cursor: 'default' },
        '&.Mui-focusVisible': { outline: `3px solid ${tokens.rackingBlue}`, outlineOffset: 2, zIndex: 2 },
        '@media (hover: hover)': interactive
          ? { '&:hover': { borderColor: state === 'free' ? tokens.freeText : tokens.occupiedRed, filter: 'brightness(0.98)' } }
          : {},
        '&:hover .load-hint, &.Mui-focusVisible .load-hint': { opacity: 1 },
        // Painted corner tick (top right), like a floor-marking registration mark.
        '&::after': isTransfer
          ? undefined
          : {
              content: '""',
              position: 'absolute',
              top: 4,
              right: 4,
              width: { xs: 6, sm: 10 },
              height: { xs: 6, sm: 10 },
              borderTop: '2px solid',
              borderRight: '2px solid',
              borderColor: 'currentColor',
              opacity: 0.45,
            },
      }}
    >
      {isTransfer ? (
        <Box
          sx={{
            m: 'auto',
            px: { xs: 0.5, sm: 1 },
            py: { xs: 0.25, sm: 0.75 },
            bgcolor: tokens.surface,
            color: tokens.ink,
            borderRadius: '4px',
            border: `2px solid ${tokens.ink}`,
            textAlign: 'center',
            maxWidth: '100%',
          }}
        >
          <Typography
            component="span"
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5, fontFamily: fonts.display, fontWeight: 700, fontSize: { xs: '0.875rem', sm: '1.25rem' }, lineHeight: 1.1 }}
          >
            <StateIcon state={state} sx={{ fontSize: { xs: 14, sm: 20 } }} aria-hidden />
            {location.code}
          </Typography>
          <Typography component="span" sx={{ ...smallText, display: 'block', fontWeight: 600 }}>
            {stateLabel}
          </Typography>
        </Box>
      ) : (
        <>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, width: '100%' }}>
            <Typography
              component="span"
              sx={{
                fontFamily: fonts.display,
                fontWeight: 700,
                fontSize: { xs: '1rem', sm: '1.625rem' },
                lineHeight: 1,
                color: state === 'free' ? tokens.freeText : tokens.occupiedRed,
              }}
            >
              {location.code}
            </Typography>
            <StateIcon state={state} sx={{ fontSize: { xs: 13, sm: 18 }, color: colors.main }} aria-hidden />
          </Box>
          <Box sx={{ width: '100%', minWidth: 0 }}>
            <Typography component="span" sx={{ ...smallText, display: 'block', fontWeight: 600 }}>
              {stateLabel}
            </Typography>
            {pallet && (
              <>
                <Typography
                  component="span"
                  noWrap
                  title={pallet.pallet_number}
                  sx={{ ...smallText, display: 'block', color: tokens.ink, fontWeight: 600 }}
                >
                  {pallet.pallet_number}
                </Typography>
                <Typography
                  component="span"
                  noWrap
                  title={pallet.product_name}
                  sx={{ ...smallText, display: { xs: 'none', sm: 'block' }, color: tokens.muted }}
                >
                  {pallet.product_name}
                </Typography>
              </>
            )}
            {loadable && (
              <Typography
                component="span"
                className="load-hint"
                aria-hidden
                sx={{
                  ...smallText,
                  display: { xs: 'none', sm: 'inline-block' },
                  mt: 0.5,
                  px: 0.75,
                  borderRadius: '4px',
                  bgcolor: tokens.freeText,
                  color: '#fff',
                  fontWeight: 600,
                  opacity: 0,
                  transition: 'opacity 120ms',
                }}
              >
                + Load
              </Typography>
            )}
          </Box>
        </>
      )}
    </ButtonBase>
  );
}
