import { useMemo, useState } from 'react';
import { Box, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TableSortLabel, Typography } from '@mui/material';
import type { Pallet } from '../api/types';
import { formatDateTime } from '../utils/format';
import { StatusChip } from './StatusChip';

type SortKey = 'location' | 'age';

interface PalletsTableProps {
  pallets: Pallet[];
  testId?: string;
  /** Allow sorting by location and age (oldest first by default when on). */
  sortable?: boolean;
  emptyText?: string;
}

const loadedAt = (p: Pallet) => new Date(p.loaded_at).getTime();
const locationOf = (p: Pallet) => p.location ?? p.stored_location ?? '';

export function PalletsTable({ pallets, testId, sortable = false, emptyText = 'No pallets in stock. Load one from the map.' }: PalletsTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('age');
  const [direction, setDirection] = useState<'asc' | 'desc'>('asc');

  const rows = useMemo(() => {
    if (!sortable) return pallets;
    const sign = direction === 'asc' ? 1 : -1;
    return [...pallets].sort((a, b) =>
      sortKey === 'location'
        ? sign * locationOf(a).localeCompare(locationOf(b), undefined, { numeric: true })
        : sign * (loadedAt(a) - loadedAt(b)),
    );
  }, [pallets, sortable, sortKey, direction]);

  const sortBy = (key: SortKey) => {
    if (key === sortKey) setDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setDirection('asc');
    }
  };

  if (pallets.length === 0) {
    return (
      <Box sx={{ px: 2.5, py: 3 }}>
        <Typography variant="body2" color="text.secondary">
          {emptyText}
        </Typography>
      </Box>
    );
  }

  const header = (key: SortKey, label: string) =>
    sortable ? (
      <TableSortLabel active={sortKey === key} direction={sortKey === key ? direction : 'asc'} onClick={() => sortBy(key)}>
        {label}
      </TableSortLabel>
    ) : (
      label
    );

  return (
    <TableContainer sx={{ overflowX: 'auto' }}>
      <Table size="small" data-testid={testId} aria-label="Pallets">
        <TableHead>
          <TableRow>
            <TableCell>Pallet</TableCell>
            <TableCell>Product</TableCell>
            <TableCell align="right">Qty</TableCell>
            <TableCell sortDirection={sortable && sortKey === 'location' ? direction : false}>{header('location', 'Location')}</TableCell>
            <TableCell>Status</TableCell>
            <TableCell sortDirection={sortable && sortKey === 'age' ? direction : false}>{header('age', 'Loaded')}</TableCell>
            <TableCell>Barcode</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((p) => (
            <TableRow key={p.id} hover data-testid={`pallet-row-${p.pallet_number}`}>
              <TableCell sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{p.pallet_number}</TableCell>
              <TableCell sx={{ minWidth: 160 }}>{p.product_name}</TableCell>
              <TableCell align="right">{p.quantity.toLocaleString()}</TableCell>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>
                {p.location ?? (
                  <Typography component="span" variant="body2" color="text.secondary">
                    was {p.stored_location}
                  </Typography>
                )}
              </TableCell>
              <TableCell>
                <StatusChip tone={p.status === 'IN_STOCK' ? 'occupied' : 'neutral'} label={p.status === 'IN_STOCK' ? 'In stock' : 'Unloaded'} />
              </TableCell>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>
                {formatDateTime(p.loaded_at)}
                {p.loaded_by && (
                  <Typography component="span" variant="body2" color="text.secondary">
                    {' '}
                    by {p.loaded_by}
                  </Typography>
                )}
              </TableCell>
              <TableCell sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>{p.barcode}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
