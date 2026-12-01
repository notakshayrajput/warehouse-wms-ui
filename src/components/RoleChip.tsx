import { Box } from '@mui/material';
import type { Role } from '../api/types';
import { tokens } from '../theme';

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: 'Admin',
  AUDITOR: 'Auditor',
  TECHNICIAN: 'Technician',
};

/** Small role tag; `onDark` for the ink navigation surfaces. */
export function RoleChip({ role, onDark = false }: { role: Role; onDark?: boolean }) {
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-block',
        px: 0.75,
        py: 0.125,
        borderRadius: '4px',
        fontSize: '0.8125rem',
        fontWeight: 600,
        lineHeight: 1.4,
        whiteSpace: 'nowrap',
        bgcolor: onDark ? 'rgba(255,255,255,0.12)' : '#E6ECF4',
        color: onDark ? '#E3E8EC' : tokens.rackingBlue,
      }}
    >
      {ROLE_LABEL[role]}
    </Box>
  );
}
