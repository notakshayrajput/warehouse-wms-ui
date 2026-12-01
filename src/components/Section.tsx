import type { ReactNode } from 'react';
import { Box, Paper, Stack, Typography } from '@mui/material';

interface SectionProps {
  title: string;
  /** Right-aligned header content (meta text or an action). */
  aside?: ReactNode;
  /** Let a table run edge to edge inside the panel. */
  flush?: boolean;
  children: ReactNode;
}

/** One bordered panel with a header: the only container style used for page sections. */
export function Section({ title, aside, flush = false, children }: SectionProps) {
  return (
    <Paper component="section" aria-label={title} sx={{ overflow: 'hidden' }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={{ xs: 0.5, sm: 2 }}
        alignItems={{ sm: 'baseline' }}
        justifyContent="space-between"
        sx={{ px: { xs: 2, sm: 2.5 }, pt: 2, pb: flush ? 1.5 : 0 }}
      >
        <Typography variant="h2">{title}</Typography>
        {aside}
      </Stack>
      <Box sx={flush ? undefined : { px: { xs: 2, sm: 2.5 }, pt: 1.5, pb: 2.5 }}>{children}</Box>
    </Paper>
  );
}
