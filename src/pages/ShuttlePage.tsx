import { useQuery } from '@tanstack/react-query';
import { Alert, Box, Button, Divider, LinearProgress, Paper, Skeleton, Stack, Typography } from '@mui/material';
import PrecisionManufacturingIcon from '@mui/icons-material/PrecisionManufacturing';
import * as api from '../api/endpoints';
import { getErrorMessage } from '../api/errors';
import { queryKeys } from '../api/queryKeys';
import type { ShuttleStatus } from '../api/types';
import { StatusChip, type ChipTone } from '../components/StatusChip';
import { fonts, tokens } from '../theme';
import { formatDateTime } from '../utils/format';

const STATUS: Record<ShuttleStatus, { tone: ChipTone; label: string }> = {
  IDLE: { tone: 'free', label: 'Idle' },
  BUSY: { tone: 'info', label: 'Busy' },
  CHARGING: { tone: 'warning', label: 'Charging' },
  ERROR: { tone: 'occupied', label: 'Error' },
  OFFLINE: { tone: 'neutral', label: 'Offline' },
};

function batteryLevel(percent: number): { color: string; label: string } {
  if (percent >= 50) return { color: tokens.freeGreen, label: 'Good' };
  if (percent >= 20) return { color: tokens.amber, label: 'Low' };
  return { color: tokens.occupiedRed, label: 'Critical' };
}

export function ShuttlePage() {
  const shuttleQuery = useQuery({ queryKey: queryKeys.shuttle, queryFn: api.fetchShuttle, refetchInterval: 10000 });
  const shuttle = shuttleQuery.data;
  const level = shuttle ? batteryLevel(shuttle.battery_percent) : null;

  return (
    <Stack spacing={3} sx={{ maxWidth: 640 }}>
      <Typography variant="h1">Shuttle</Typography>
      {shuttleQuery.isError && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => void shuttleQuery.refetch()}>
              Retry
            </Button>
          }
        >
          Could not load the shuttle: {getErrorMessage(shuttleQuery.error)}
        </Alert>
      )}
      {shuttleQuery.isPending && <Skeleton variant="rounded" height={240} sx={{ borderRadius: '10px' }} />}
      {shuttle && level && (
        <Paper sx={{ p: { xs: 2.5, sm: 3 } }}>
          <Stack spacing={3} divider={<Divider />}>
            <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between" flexWrap="wrap" useFlexGap>
              <Stack direction="row" spacing={2} alignItems="center" sx={{ minWidth: 0 }}>
                <Box sx={{ width: 48, height: 48, borderRadius: '6px', display: 'grid', placeItems: 'center', bgcolor: tokens.ink, color: tokens.hazardYellow, flexShrink: 0 }}>
                  <PrecisionManufacturingIcon />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" color="text.secondary">
                    Shuttle
                  </Typography>
                  <Typography
                    data-testid="shuttle-identifier"
                    sx={{ fontFamily: fonts.display, fontWeight: 700, fontSize: '2.125rem', lineHeight: 1.1, overflowWrap: 'anywhere' }}
                  >
                    {shuttle.identifier}
                  </Typography>
                </Box>
              </Stack>
              <StatusChip testId="shuttle-status" tone={STATUS[shuttle.status].tone} label={STATUS[shuttle.status].label} large />
            </Stack>

            <Box>
              <Stack direction="row" alignItems="baseline" justifyContent="space-between" sx={{ mb: 1 }}>
                <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                  Battery
                </Typography>
                <Typography variant="body2" sx={{ color: level.color, fontWeight: 600 }}>
                  {level.label}
                </Typography>
              </Stack>
              <Stack direction="row" spacing={2} alignItems="center">
                <LinearProgress
                  variant="determinate"
                  value={shuttle.battery_percent}
                  aria-label={`Battery ${shuttle.battery_percent}%`}
                  sx={{ flex: 1, height: 16, bgcolor: '#E3E7E9', '& .MuiLinearProgress-bar': { bgcolor: level.color } }}
                />
                <Typography data-testid="shuttle-battery" sx={{ fontFamily: fonts.display, fontWeight: 700, fontSize: '1.625rem', minWidth: 64, textAlign: 'right' }}>
                  {shuttle.battery_percent}%
                </Typography>
              </Stack>
            </Box>

            <Typography variant="body2" color="text.secondary">
              Last updated {formatDateTime(shuttle.updated_at)}. Loads and unloads complete instantly in this console, so the shuttle
              is shown as a status record.
            </Typography>
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}
