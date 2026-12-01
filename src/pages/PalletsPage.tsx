import { useDeferredValue, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert, MenuItem, Paper, Skeleton, Stack, TextField, Typography } from '@mui/material';
import * as api from '../api/endpoints';
import { getErrorMessage } from '../api/errors';
import { queryKeys } from '../api/queryKeys';
import type { PalletStatusFilter } from '../api/types';
import { MovementsTable } from '../components/MovementsTable';
import { PalletsTable } from '../components/PalletsTable';

const STATUS_OPTIONS: Array<{ value: PalletStatusFilter; label: string }> = [
  { value: 'IN_STOCK', label: 'In stock' },
  { value: 'UNLOADED', label: 'Unloaded' },
  { value: 'ALL', label: 'All' },
];

export function PalletsPage() {
  const [status, setStatus] = useState<PalletStatusFilter>('IN_STOCK');
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);

  const palletsQuery = useQuery({
    queryKey: queryKeys.pallets(status, deferredSearch),
    queryFn: () => api.fetchPallets(status, deferredSearch),
    refetchInterval: 10000,
  });
  const movementsQuery = useQuery({
    queryKey: queryKeys.movements(50),
    queryFn: () => api.fetchMovements(50),
    refetchInterval: 10000,
  });

  return (
    <Stack spacing={3}>
      <Typography variant="h1">Pallets & movements</Typography>

      <Paper sx={{ p: 2 }}>
        <Stack spacing={2}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="Search number, barcode or product"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              size="small"
              sx={{ flex: 1 }}
              inputProps={{ 'data-testid': 'pallet-search' }}
            />
            <TextField
              select
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value as PalletStatusFilter)}
              size="small"
              sx={{ minWidth: 160 }}
            >
              {STATUS_OPTIONS.map((o) => (
                <MenuItem key={o.value} value={o.value}>
                  {o.label}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
          {palletsQuery.isError && <Alert severity="error">{getErrorMessage(palletsQuery.error)}</Alert>}
          {palletsQuery.isPending ? (
            <Skeleton variant="rounded" height={160} />
          ) : (
            <PalletsTable pallets={palletsQuery.data ?? []} testId="pallets-table" />
          )}
        </Stack>
      </Paper>

      <Paper sx={{ p: 2 }}>
        <Typography variant="h2" sx={{ mb: 1 }}>
          Recent movements
        </Typography>
        {movementsQuery.isError && <Alert severity="error">{getErrorMessage(movementsQuery.error)}</Alert>}
        {movementsQuery.isPending ? (
          <Skeleton variant="rounded" height={160} />
        ) : (
          <MovementsTable movements={movementsQuery.data ?? []} testId="movements-table" />
        )}
      </Paper>
    </Stack>
  );
}
