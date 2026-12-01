import { Box } from '@mui/material';
import { tokens } from '../theme';

export type ChipTone = 'free' | 'occupied' | 'info' | 'warning' | 'neutral';

const TONES: Record<ChipTone, { bg: string; fg: string; dot: string }> = {
  free: { bg: tokens.freeTint, fg: tokens.freeText, dot: tokens.freeGreen },
  occupied: { bg: tokens.occupiedTint, fg: tokens.occupiedRed, dot: tokens.occupiedRed },
  info: { bg: '#E6ECF4', fg: tokens.rackingBlue, dot: tokens.rackingBlue },
  warning: { bg: '#FBF0D9', fg: '#7A4A00', dot: tokens.amber },
  neutral: { bg: '#EEF0F1', fg: tokens.muted, dot: '#8A959D' },
};

/** Quiet status tag with a dot, so state is never carried by colour alone (the text says it). */
export function StatusChip({ tone, label, testId, large = false }: { tone: ChipTone; label: string; testId?: string; large?: boolean }) {
  const t = TONES[tone];
  return (
    <Box
      component="span"
      data-testid={testId}
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        px: large ? 1.25 : 0.75,
        height: large ? 32 : 22,
        borderRadius: '6px',
        bgcolor: t.bg,
        color: t.fg,
        fontSize: large ? '0.9375rem' : '0.8125rem',
        fontWeight: 600,
        whiteSpace: 'nowrap',
        '&::before': { content: '""', width: 6, height: 6, borderRadius: '50%', bgcolor: t.dot, flexShrink: 0 },
      }}
    >
      {label}
    </Box>
  );
}
