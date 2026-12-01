import { useQuery } from '@tanstack/react-query';
import { Alert, Box, Chip, LinearProgress, Paper, Skeleton, Stack, Typography } from '@mui/material';
import BatteryChargingFullIcon from '@mui/icons-material/BatteryChargingFull';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import * as api from '../api/endpoints';
import { getErrorMessage } from '../api/errors';
import { queryKeys } from '../api/queryKeys';
import type { ShuttleStatus } from '../api/types';
import { formatDateTime } from '../utils/format';

const STATUS_COLOR: Record<ShuttleStatus, 'success' | 'info' | 'warning' | 'error' | 'default'> = {
  IDLE: 'success',
  BUSY: 'info',
  CHARGING: 'warning',
  ERROR: 'error',
  OFFLINE: 'default',
};

function batteryColor(percent: number): 'success' | 'warning' | 'error' {
  if (percent >= 50) return 'success';
  if (percent >= 20) return 'warning';
  return 'error';
}

export function ShuttlePage() {
  const shuttleQuery = useQuery({ queryKey: queryKeys.shuttle, queryFn: api.fetchShuttle, refetchInterval: 10000 });
  const shuttle = shuttleQuery.data;

  return (
    <Stack spacing={2} sx={{ maxWidth: 560 }}>
      <Typography variant="h1">Shuttle status</Typography>
      {shuttleQuery.isError && <Alert severity="error">Could not load shuttle: {getErrorMessage(shuttleQuery.error)}</Alert>}
      {shuttleQuery.isPending && <Skeleton variant="rounded" height={180} />}
      {shuttle && (
        <Paper sx={{ p: 3 }}>
          <Stack spacing={2.5}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <LocalShippingIcon color="primary" fontSize="large" />
              <Box>
                <Typography variant="overline" color="text.secondary">
                  Identifier
                </Typography>
                <Typography variant="h2" data-testid="shuttle-identifier">
                  {shuttle.identifier}
                </Typography>
              </Box>
            </Stack>
            <Box>
              <Typography variant="overline" color="text.secondary" component="div">
                Status
              </Typography>
              <Chip data-testid="shuttle-status" label={shuttle.status} color={STATUS_COLOR[shuttle.status]} />
            </Box>
            <Box>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                <BatteryChargingFullIcon color={batteryColor(shuttle.battery_percent)} />
                <Typography variant="overline" color="text.secondary">
                  Battery
                </Typography>
                <Typography data-testid="shuttle-battery" sx={{ fontWeight: 700 }}>
                  {shuttle.battery_percent}%
                </Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={shuttle.battery_percent}
                color={batteryColor(shuttle.battery_percent)}
                sx={{ height: 10, borderRadius: 5 }}
                aria-label={`Battery ${shuttle.battery_percent}%`}
              />
            </Box>
            <Typography variant="caption" color="text.secondary">
              Last updated {formatDateTime(shuttle.updated_at)}. Values are read from the database; loads and unloads
              complete instantly in this application.
            </Typography>
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}
