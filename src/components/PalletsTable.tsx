import { Chip, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import type { Pallet } from '../api/types';
import { formatDateTime } from '../utils/format';

export function PalletsTable({ pallets, testId }: { pallets: Pallet[]; testId?: string }) {
  if (pallets.length === 0) {
    return <Typography color="text.secondary">No pallets match.</Typography>;
  }
  return (
    <TableContainer sx={{ overflowX: 'auto' }}>
      <Table size="small" data-testid={testId} aria-label="Pallets">
        <TableHead>
          <TableRow>
            <TableCell>Pallet</TableCell>
            <TableCell>Barcode</TableCell>
            <TableCell>Product</TableCell>
            <TableCell align="right">Qty</TableCell>
            <TableCell>Location</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Loaded</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {pallets.map((p) => (
            <TableRow key={p.id} data-testid={`pallet-row-${p.pallet_number}`}>
              <TableCell sx={{ fontWeight: 600 }}>{p.pallet_number}</TableCell>
              <TableCell>{p.barcode}</TableCell>
              <TableCell>{p.product_name}</TableCell>
              <TableCell align="right">{p.quantity}</TableCell>
              <TableCell>{p.location ?? `${p.stored_location} (was)`}</TableCell>
              <TableCell>
                <Chip
                  size="small"
                  label={p.status === 'IN_STOCK' ? 'In stock' : 'Unloaded'}
                  color={p.status === 'IN_STOCK' ? 'success' : 'default'}
                  variant="outlined"
                />
              </TableCell>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>
                {formatDateTime(p.loaded_at)}
                {p.loaded_by ? ` · ${p.loaded_by}` : ''}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
