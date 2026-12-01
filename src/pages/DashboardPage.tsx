import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Paper,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import * as api from '../api/endpoints';
import { getErrorMessage } from '../api/errors';
import { queryKeys } from '../api/queryKeys';
import { HistoryChart } from '../components/HistoryChart';
import { MovementsTable } from '../components/MovementsTable';
import { PalletsTable } from '../components/PalletsTable';
import { Section } from '../components/Section';
import { TableSkeleton } from '../components/TableSkeleton';
import { fonts, tokens } from '../theme';
import { formatDateTime, formatDay } from '../utils/format';

const HISTORY_DAYS = 7;
const REFRESH_MS = 5000;

function Stat({ label, value, hint, testId, color }: { label: string; value: ReactNode; hint?: ReactNode; testId: string; color?: string }) {
  return (
    <Box sx={{ bgcolor: 'background.paper', px: { xs: 2, sm: 2.5 }, py: 2, minWidth: 0 }}>
      <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
        {label}
      </Typography>
      <Typography
        component="p"
        data-testid={testId}
        sx={{ fontFamily: fonts.display, fontWeight: 700, fontSize: { xs: '1.625rem', sm: '2.125rem' }, lineHeight: 1.15, color: color ?? 'text.primary' }}
      >
        {value}
      </Typography>
      {hint && (
        <Typography variant="caption" color="text.secondary" component="p">
          {hint}
        </Typography>
      )}
    </Box>
  );
}

function RetryAlert({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Alert
      severity="error"
      action={
        <Button color="inherit" size="small" onClick={onRetry}>
          Retry
        </Button>
      }
    >
      {message}
    </Alert>
  );
}

export function DashboardPage() {
  const summaryQuery = useQuery({ queryKey: queryKeys.summary, queryFn: api.fetchDashboardSummary, refetchInterval: REFRESH_MS });
  const historyQuery = useQuery({
    queryKey: queryKeys.history(HISTORY_DAYS),
    queryFn: () => api.fetchDashboardHistory(HISTORY_DAYS),
    refetchInterval: 30000,
  });
  const palletsQuery = useQuery({
    queryKey: queryKeys.pallets('IN_STOCK', ''),
    queryFn: () => api.fetchPallets('IN_STOCK'),
    refetchInterval: REFRESH_MS,
  });
  const movementsQuery = useQuery({
    queryKey: queryKeys.movements(10),
    queryFn: () => api.fetchMovements(10),
    refetchInterval: REFRESH_MS,
  });

  const summary = summaryQuery.data;
  const history = historyQuery.data;

  return (
    <Stack spacing={3}>
      <Typography variant="h1">Dashboard</Typography>

      {summaryQuery.isError && (
        <RetryAlert message={`Summary unavailable: ${getErrorMessage(summaryQuery.error)}`} onRetry={() => void summaryQuery.refetch()} />
      )}
      {summary ? (
        <Paper
          component="section"
          aria-label="Warehouse summary"
          sx={{
            overflow: 'hidden',
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(5, minmax(0, 1fr))' },
            gap: '1px',
            bgcolor: tokens.divider,
            '& > :last-child': { gridColumn: { xs: '1 / -1', md: 'auto' } },
          }}
        >
          <Stat label="Occupied" value={summary.occupied} testId="stat-occupied" color={tokens.occupiedRed} hint={`of ${summary.total_storage} storage bays`} />
          <Stat label="Free" value={summary.free} testId="stat-free" color={tokens.freeText} hint="ready for loading" />
          <Stat label="Utilisation" value={`${summary.occupancy_percent}%`} testId="stat-occupancy" hint="of storage bays in use" />
          <Stat
            label="Units in stock"
            value={summary.total_quantity.toLocaleString()}
            testId="stat-quantity"
            hint={`${summary.distinct_products} ${summary.distinct_products === 1 ? 'product' : 'products'}`}
          />
          <Stat
            label="Loads and unloads today"
            value={`${summary.loads_today} / ${summary.unloads_today}`}
            testId="stat-today"
            hint="UTC calendar day"
          />
        </Paper>
      ) : (
        summaryQuery.isPending && <Skeleton variant="rounded" height={108} sx={{ borderRadius: '10px' }} />
      )}

      <Section title={`Occupancy over the last ${HISTORY_DAYS} days`}>
        {historyQuery.isError && (
          <RetryAlert message={`History unavailable: ${getErrorMessage(historyQuery.error)}`} onRetry={() => void historyQuery.refetch()} />
        )}
        {historyQuery.isPending && <Skeleton variant="rounded" height={280} />}
        {history && (
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary" data-testid="history-definition">
              {history.definition ||
                'Each bar shows the pallets in stock at the end of that UTC day (now, for today); free is 24 minus occupied.'}
            </Typography>
            <HistoryChart days={history.days} />
            <TableContainer sx={{ overflowX: 'auto', border: `1px solid ${tokens.divider}`, borderRadius: '6px' }}>
              <Table size="small" data-testid="history-table" aria-label="Daily occupancy history">
                <TableHead>
                  <TableRow>
                    <TableCell>Date (UTC)</TableCell>
                    <TableCell align="right">Occupied</TableCell>
                    <TableCell align="right">Free</TableCell>
                    <TableCell align="right">Loads</TableCell>
                    <TableCell align="right">Unloads</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {history.days.map((day) => (
                    <TableRow key={day.date} data-testid="history-row">
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        <Box component="span" title={day.date}>
                          {formatDay(day.date)}
                        </Box>
                      </TableCell>
                      <TableCell align="right">{day.occupied}</TableCell>
                      <TableCell align="right">{day.free}</TableCell>
                      <TableCell align="right">{day.loads}</TableCell>
                      <TableCell align="right">{day.unloads}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Stack>
        )}
      </Section>

      <Section
        title="Pallets in stock"
        aside={
          summary?.oldest_pallet && (
            <Typography variant="body2" color="text.secondary" data-testid="stat-oldest">
              Oldest: {summary.oldest_pallet.pallet_number} in {summary.oldest_pallet.location}, since{' '}
              {formatDateTime(summary.oldest_pallet.loaded_at)}
            </Typography>
          )
        }
        flush
      >
        {palletsQuery.isError && (
          <Box sx={{ p: 2 }}>
            <RetryAlert message={getErrorMessage(palletsQuery.error)} onRetry={() => void palletsQuery.refetch()} />
          </Box>
        )}
        {palletsQuery.isPending && <TableSkeleton />}
        {palletsQuery.data && <PalletsTable pallets={palletsQuery.data} testId="dashboard-pallets-table" sortable />}
      </Section>

      <Section title="Recent movements" flush>
        {movementsQuery.isError && (
          <Box sx={{ p: 2 }}>
            <RetryAlert message={getErrorMessage(movementsQuery.error)} onRetry={() => void movementsQuery.refetch()} />
          </Box>
        )}
        {movementsQuery.isPending && <TableSkeleton />}
        {movementsQuery.data && <MovementsTable movements={movementsQuery.data} testId="dashboard-movements-table" />}
      </Section>
    </Stack>
  );
}
