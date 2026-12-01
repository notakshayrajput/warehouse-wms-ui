import { useDeferredValue, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert, Box, Button, InputAdornment, MenuItem, Stack, TextField, Typography } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import * as api from '../api/endpoints';
import { getErrorMessage } from '../api/errors';
import { queryKeys } from '../api/queryKeys';
import type { PalletStatusFilter } from '../api/types';
import { MovementsTable } from '../components/MovementsTable';
import { PalletsTable } from '../components/PalletsTable';
import { Section } from '../components/Section';
import { TableSkeleton } from '../components/TableSkeleton';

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

  const emptyText = deferredSearch
    ? `No pallets match "${deferredSearch}". Check the number or barcode, or clear the search.`
    : status === 'IN_STOCK'
      ? 'No pallets in stock. Load one from the map.'
      : 'No pallets to show for this filter.';

  return (
    <Stack spacing={3}>
      <Typography variant="h1">Pallets & movements</Typography>

      <Section
        title="Pallets"
        flush
        aside={
          palletsQuery.data && (
            <Typography variant="body2" color="text.secondary">
              {palletsQuery.data.length} shown
            </Typography>
          )
        }
      >
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ px: { xs: 2, sm: 2.5 }, pb: 2 }}>
          <TextField
            placeholder="Search by pallet number, barcode or product"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            size="small"
            sx={{ flex: 1, maxWidth: { sm: 420 } }}
            inputProps={{ 'data-testid': 'pallet-search', 'aria-label': 'Search pallets' }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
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
        {palletsQuery.isError && (
          <Box sx={{ px: 2.5, pb: 2 }}>
            <Alert
              severity="error"
              action={
                <Button color="inherit" size="small" onClick={() => void palletsQuery.refetch()}>
                  Retry
                </Button>
              }
            >
              {getErrorMessage(palletsQuery.error)}
            </Alert>
          </Box>
        )}
        {palletsQuery.isPending ? (
          <TableSkeleton />
        ) : (
          <PalletsTable pallets={palletsQuery.data ?? []} testId="pallets-table" emptyText={emptyText} />
        )}
      </Section>

      <Section title="Recent movements" flush>
        {movementsQuery.isError && (
          <Box sx={{ px: 2.5, pb: 2 }}>
            <Alert severity="error">{getErrorMessage(movementsQuery.error)}</Alert>
          </Box>
        )}
        {movementsQuery.isPending ? <TableSkeleton /> : <MovementsTable movements={movementsQuery.data ?? []} testId="movements-table" />}
      </Section>
    </Stack>
  );
}
