import type { ReactNode } from 'react';
import { Paper, Stack, Typography } from '@mui/material';

interface StatCardProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  color?: string;
  testId?: string;
}

export function StatCard({ label, value, hint, icon, color, testId }: StatCardProps) {
  return (
    <Paper sx={{ p: 2, height: '100%', borderLeft: color ? `4px solid ${color}` : undefined }}>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ color: color ?? 'text.secondary' }}>
        {icon}
        <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1.4 }}>
          {label}
        </Typography>
      </Stack>
      <Typography variant="h4" component="p" data-testid={testId} sx={{ fontWeight: 700, color: color ?? 'text.primary' }}>
        {value}
      </Typography>
      {hint && (
        <Typography variant="caption" color="text.secondary" component="div">
          {hint}
        </Typography>
      )}
    </Paper>
  );
}
