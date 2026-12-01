import { Box, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import type { Movement } from '../api/types';
import { formatDateTime } from '../utils/format';
import { StatusChip } from './StatusChip';

export function MovementsTable({ movements, testId }: { movements: Movement[]; testId?: string }) {
  if (movements.length === 0) {
    return (
      <Box sx={{ px: 2.5, py: 3 }}>
        <Typography variant="body2" color="text.secondary">
          No movements yet. Loads and unloads appear here as they happen.
        </Typography>
      </Box>
    );
  }
  return (
    <TableContainer sx={{ overflowX: 'auto' }}>
      <Table size="small" data-testid={testId} aria-label="Recent movements">
        <TableHead>
          <TableRow>
            <TableCell>Time</TableCell>
            <TableCell>Movement</TableCell>
            <TableCell>Pallet</TableCell>
            <TableCell>Product</TableCell>
            <TableCell align="right">Qty</TableCell>
            <TableCell>Bay</TableCell>
            <TableCell>By</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {movements.map((m) => (
            <TableRow key={m.id} hover>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDateTime(m.created_at)}</TableCell>
              <TableCell>
                <StatusChip tone={m.movement_type === 'LOAD' ? 'info' : 'neutral'} label={m.movement_type === 'LOAD' ? 'Load' : 'Unload'} />
              </TableCell>
              <TableCell sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{m.pallet_number}</TableCell>
              <TableCell sx={{ minWidth: 160 }}>{m.product_name}</TableCell>
              <TableCell align="right">{m.quantity.toLocaleString()}</TableCell>
              <TableCell>{m.location}</TableCell>
              <TableCell sx={{ color: 'text.secondary' }}>{m.performed_by ?? 'Unknown'}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
