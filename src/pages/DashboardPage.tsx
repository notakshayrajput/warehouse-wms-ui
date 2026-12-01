import { useQuery } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Grid2 as Grid,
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
import InventoryIcon from '@mui/icons-material/Inventory2';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import PercentIcon from '@mui/icons-material/Percent';
import CategoryIcon from '@mui/icons-material/Category';
import SwapVertIcon from '@mui/icons-material/SwapVert';
import HourglassBottomIcon from '@mui/icons-material/HourglassBottom';
import * as api from '../api/endpoints';
import { getErrorMessage } from '../api/errors';
import { queryKeys } from '../api/queryKeys';
import { HistoryChart } from '../components/HistoryChart';
import { MovementsTable } from '../components/MovementsTable';
import { PalletsTable } from '../components/PalletsTable';
import { StatCard } from '../components/StatCard';
import { stateColors } from '../theme';
import { formatDateTime, formatDay } from '../utils/format';

const HISTORY_DAYS = 7;
const REFRESH_MS = 5000;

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
      <Typography variant="h1">Auditor dashboard</Typography>

      {summaryQuery.isError && <Alert severity="error">Summary unavailable: {getErrorMessage(summaryQuery.error)}</Alert>}
      {summary ? (
        <Grid container spacing={2}>
          <Grid size={{ xs: 6, md: 4, lg: 2 }}>
            <StatCard
              label="Occupied"
              value={summary.occupied}
              testId="stat-occupied"
              color={stateColors.occupied.main}
              icon={<InventoryIcon fontSize="small" />}
              hint={`of ${summary.total_storage} storage locations`}
            />
          </Grid>
          <Grid size={{ xs: 6, md: 4, lg: 2 }}>
            <StatCard
              label="Free"
              value={summary.free}
              testId="stat-free"
              color={stateColors.free.main}
              icon={<CheckCircleOutlineIcon fontSize="small" />}
              hint="available for loading"
            />
          </Grid>
          <Grid size={{ xs: 6, md: 4, lg: 2 }}>
            <StatCard
              label="Occupancy"
              value={`${summary.occupancy_percent}%`}
              testId="stat-occupancy"
              icon={<PercentIcon fontSize="small" />}
            />
          </Grid>
          <Grid size={{ xs: 6, md: 4, lg: 2 }}>
            <StatCard
              label="Units in stock"
              value={summary.total_quantity.toLocaleString()}
              testId="stat-quantity"
              icon={<CategoryIcon fontSize="small" />}
              hint={`${summary.distinct_products} distinct product(s)`}
            />
          </Grid>
          <Grid size={{ xs: 6, md: 4, lg: 2 }}>
            <StatCard
              label="Today"
              value={`${summary.loads_today} / ${summary.unloads_today}`}
              testId="stat-today"
              icon={<SwapVertIcon fontSize="small" />}
              hint="loads / unloads (UTC day)"
            />
          </Grid>
          <Grid size={{ xs: 6, md: 4, lg: 2 }}>
            <StatCard
              label="Oldest pallet"
              value={summary.oldest_pallet ? summary.oldest_pallet.pallet_number : '—'}
              testId="stat-oldest"
              compact
              icon={<HourglassBottomIcon fontSize="small" />}
              hint={
                summary.oldest_pallet
                  ? `${summary.oldest_pallet.location} · since ${formatDateTime(summary.oldest_pallet.loaded_at)}`
                  : 'warehouse is empty'
              }
            />
          </Grid>
        </Grid>
      ) : (
        summaryQuery.isPending && <Skeleton variant="rounded" height={110} />
      )}

      <Paper sx={{ p: 2 }}>
        <Typography variant="h2">Occupancy over the last {HISTORY_DAYS} days</Typography>
        {historyQuery.isError && <Alert severity="error">History unavailable: {getErrorMessage(historyQuery.error)}</Alert>}
        {historyQuery.isPending && <Skeleton variant="rounded" height={280} />}
        {history && (
          <Stack spacing={2} sx={{ mt: 1 }}>
            <HistoryChart days={history.days} />
            <Typography variant="body2" color="text.secondary" data-testid="history-definition">
              <strong>How daily values are defined:</strong>{' '}
              {history.definition ||
                'Occupied = pallets in stock at the end of each UTC day (now, for today); free = 24 - occupied. ' +
                  "Today's bar therefore matches the live map."}
            </Typography>
            <TableContainer sx={{ overflowX: 'auto' }}>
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
                      <TableCell>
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
      </Paper>

      <Paper sx={{ p: 2 }}>
        <Typography variant="h2" sx={{ mb: 1 }}>
          Pallets in stock
        </Typography>
        {palletsQuery.isError && <Alert severity="error">{getErrorMessage(palletsQuery.error)}</Alert>}
        {palletsQuery.data && <PalletsTable pallets={palletsQuery.data} testId="dashboard-pallets-table" />}
      </Paper>

      <Paper sx={{ p: 2 }}>
        <Typography variant="h2" sx={{ mb: 1 }}>
          Recent movements
        </Typography>
        {movementsQuery.isError && <Alert severity="error">{getErrorMessage(movementsQuery.error)}</Alert>}
        {movementsQuery.data && <MovementsTable movements={movementsQuery.data} testId="dashboard-movements-table" />}
      </Paper>
    </Stack>
  );
}
