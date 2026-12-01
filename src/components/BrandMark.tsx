import { Box, Stack, Typography } from '@mui/material';
import { fonts, hazardStripes, tokens } from '../theme';

/** Tiny 5x5 floor plan used as the product mark and, larger, as the login motif. */
export function FloorMotif({ size = 20, bay }: { size?: number; bay?: (index: number) => string }) {
  const gap = Math.max(1, Math.round(size / 20));
  const cell = (size - gap * 4) / 5;
  const colour = bay ?? ((i: number) => (i === 0 ? 'hazard' : [2, 4, 7, 11, 13, 16, 19, 23].includes(i) ? tokens.occupiedRed : tokens.freeGreen));
  return (
    <Box aria-hidden sx={{ display: 'grid', gridTemplateColumns: `repeat(5, ${cell}px)`, gap: `${gap}px`, flexShrink: 0 }}>
      {Array.from({ length: 25 }, (_, i) => {
        const c = colour(i);
        return (
          <Box
            key={i}
            sx={{
              width: cell,
              height: cell,
              borderRadius: size > 60 ? '4px' : '1px',
              background: c === 'hazard' ? hazardStripes : c,
              backgroundSize: c === 'hazard' && size <= 60 ? '6px 6px' : undefined,
            }}
          />
        );
      })}
    </Box>
  );
}

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Stack direction="row" spacing={1.25} alignItems="center">
      <FloorMotif size={compact ? 18 : 22} />
      <Typography
        component="span"
        noWrap
        sx={{ fontFamily: fonts.display, fontWeight: 700, fontSize: compact ? '1.125rem' : '1.25rem', color: '#fff', lineHeight: 1 }}
      >
        Shuttle WMS
      </Typography>
    </Stack>
  );
}
