import { Chip, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import type { Movement } from '../api/types';
import { formatDateTime } from '../utils/format';

export function MovementsTable({ movements, testId }: { movements: Movement[]; testId?: string }) {
  if (movements.length === 0) {
    return <Typography color="text.secondary">No movements recorded yet.</Typography>;
  }
  return (
    <TableContainer sx={{ overflowX: 'auto' }}>
      <Table size="small" data-testid={testId} aria-label="Recent movements">
        <TableHead>
          <TableRow>
            <TableCell>Time</TableCell>
            <TableCell>Type</TableCell>
            <TableCell>Pallet</TableCell>
            <TableCell>Product</TableCell>
            <TableCell align="right">Qty</TableCell>
            <TableCell>Location</TableCell>
            <TableCell>By</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {movements.map((m) => (
            <TableRow key={m.id}>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDateTime(m.created_at)}</TableCell>
              <TableCell>
                <Chip
                  size="small"
                  label={m.movement_type}
                  color={m.movement_type === 'LOAD' ? 'primary' : 'default'}
                  variant="outlined"
                />
              </TableCell>
              <TableCell>{m.pallet_number}</TableCell>
              <TableCell>{m.product_name}</TableCell>
              <TableCell align="right">{m.quantity}</TableCell>
              <TableCell>{m.location}</TableCell>
              <TableCell>{m.performed_by ?? '—'}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
