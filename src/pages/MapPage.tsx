import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Divider,
  Drawer,
  LinearProgress,
  Paper,
  Skeleton,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import * as api from '../api/endpoints';
import { getErrorMessage } from '../api/errors';
import { queryKeys } from '../api/queryKeys';
import type { Location, Movement } from '../api/types';
import { OPERATOR_ROLES, useAuth } from '../auth/AuthContext';
import { BayDetails } from '../components/BayDetails';
import { LoadDialog } from '../components/LoadDialog';
import { MapLegend } from '../components/MapLegend';
import { WarehouseGrid, WarehouseGridSkeleton } from '../components/WarehouseGrid';
import { fonts, tokens } from '../theme';
import { formatTime } from '../utils/format';

/** Polling keeps other sessions' changes visible within the 5s requirement. */
const MAP_POLL_MS = 3000;
const STORAGE_BAYS = 24;

function LiveIndicator({ updatedAt, failing }: { updatedAt: number; failing: boolean }) {
  const reconnecting = failing && updatedAt > 0;
  const color = reconnecting ? tokens.amber : tokens.freeGreen;
  return (
    <Stack direction="row" spacing={1} alignItems="center" sx={{ color: reconnecting ? tokens.amber : 'text.secondary' }}>
      <Box aria-hidden sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: color, flexShrink: 0 }} />
      <Typography variant="body2" data-testid="last-updated" aria-live="polite" sx={{ color: 'inherit', fontWeight: 500 }}>
        {reconnecting ? 'Reconnecting…' : updatedAt ? `Live, updated ${formatTime(updatedAt)}` : 'Connecting…'}
      </Typography>
    </Stack>
  );
}

function FloorSummary({ occupied, free }: { occupied: number; free: number }) {
  const utilisation = Math.round((occupied / STORAGE_BAYS) * 100);
  return (
    <Box>
      <Stack direction="row" divider={<Divider orientation="vertical" flexItem />} spacing={2}>
        <Box>
          <Typography sx={{ fontFamily: fonts.display, fontWeight: 700, fontSize: '1.625rem', lineHeight: 1.1, color: tokens.occupiedRed }} data-testid="map-occupied-count">
            {occupied}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            occupied
          </Typography>
        </Box>
        <Box>
          <Typography sx={{ fontFamily: fonts.display, fontWeight: 700, fontSize: '1.625rem', lineHeight: 1.1, color: tokens.freeText }} data-testid="map-free-count">
            {free}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            free
          </Typography>
        </Box>
        <Box>
          <Typography sx={{ fontFamily: fonts.display, fontWeight: 700, fontSize: '1.625rem', lineHeight: 1.1 }}>{utilisation}%</Typography>
          <Typography variant="body2" color="text.secondary">
            in use
          </Typography>
        </Box>
      </Stack>
      <LinearProgress
        variant="determinate"
        value={utilisation}
        aria-label={`${utilisation}% of the 24 storage bays in use`}
        sx={{ mt: 1.5, height: 8, bgcolor: tokens.freeTint, '& .MuiLinearProgress-bar': { bgcolor: tokens.occupiedRed } }}
      />
    </Box>
  );
}

function RecentActivity() {
  const query = useQuery({ queryKey: queryKeys.movements(5), queryFn: () => api.fetchMovements(5), refetchInterval: 5000 });
  return (
    <Box>
      <Typography variant="h3" component="h2" sx={{ mb: 1 }}>
        Recent activity
      </Typography>
      {query.isPending && <Skeleton variant="rounded" height={120} />}
      {query.isError && <Typography variant="body2" color="text.secondary">Activity is unavailable right now.</Typography>}
      {query.data && query.data.length === 0 && (
        <Typography variant="body2" color="text.secondary">
          No loads or unloads yet.
        </Typography>
      )}
      {query.data && query.data.length > 0 && (
        <Stack component="ol" sx={{ listStyle: 'none', p: 0, m: 0 }} divider={<Divider component="li" aria-hidden />}>
          {query.data.map((m: Movement) => (
            <Stack component="li" key={m.id} direction="row" spacing={1.5} alignItems="baseline" sx={{ py: 1 }}>
              <Box
                aria-hidden
                sx={{ width: 8, height: 8, borderRadius: '2px', flexShrink: 0, bgcolor: m.movement_type === 'LOAD' ? tokens.occupiedRed : tokens.freeGreen }}
              />
              <Typography variant="body2" sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
                {m.pallet_number} {m.movement_type === 'LOAD' ? `loaded into ${m.location}` : `unloaded from ${m.location}`}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
                {formatTime(new Date(m.created_at).getTime())}
              </Typography>
            </Stack>
          ))}
        </Stack>
      )}
    </Box>
  );
}

export function MapPage() {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const { hasRole } = useAuth();
  const canOperate = hasRole(...OPERATOR_ROLES);

  const locationsQuery = useQuery({
    queryKey: queryKeys.locations,
    queryFn: api.fetchLocations,
    refetchInterval: MAP_POLL_MS,
  });
  const locations = useMemo(() => locationsQuery.data ?? [], [locationsQuery.data]);

  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [loadOpen, setLoadOpen] = useState(false);
  const [loadLocation, setLoadLocation] = useState('');

  const freeLocations = useMemo(
    () => locations.filter((l) => !l.is_transfer_point && !l.occupied).map((l) => l.code),
    [locations],
  );
  const occupiedCount = locations.filter((l) => l.occupied).length;
  // Look up the selection in the latest poll so the details never show stale data.
  const selected = selectedCode ? (locations.find((l) => l.code === selectedCode) ?? null) : null;
  const detailsLocation = selected && !loadOpen ? selected : null;

  // Escape clears the selection (the sheet handles its own Escape on phones).
  useEffect(() => {
    if (!selectedCode) return undefined;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !loadOpen && setSelectedCode(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedCode, loadOpen]);

  const openLoad = (code = '') => {
    setLoadLocation(code);
    setLoadOpen(true);
  };

  const handleSelect = (location: Location) => {
    if (location.is_transfer_point) return;
    if (location.occupied) setSelectedCode(location.code);
    else if (canOperate) {
      setSelectedCode(location.code);
      openLoad(location.code);
    }
  };

  const closeLoad = () => {
    setLoadOpen(false);
    setSelectedCode(null);
  };

  const loadButton = canOperate && (
    <Button
      variant="contained"
      size={isDesktop ? 'medium' : 'large'}
      fullWidth={!isDesktop}
      startIcon={<AddIcon />}
      onClick={() => openLoad()}
      disabled={freeLocations.length === 0}
      data-testid="load-button"
    >
      Load pallet
    </Button>
  );

  const hasData = locations.length > 0;
  const details = detailsLocation && (
    <BayDetails location={detailsLocation} canUnload={canOperate} onClose={() => setSelectedCode(null)} />
  );

  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between" flexWrap="wrap" useFlexGap>
        <Box>
          <Typography variant="h1">Warehouse floor</Typography>
        </Box>
        <Stack direction="row" spacing={3} alignItems="center">
          <LiveIndicator updatedAt={locationsQuery.dataUpdatedAt} failing={locationsQuery.isError} />
          {isDesktop && loadButton}
        </Stack>
      </Stack>

      {locationsQuery.isError && !hasData && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => void locationsQuery.refetch()}>
              Retry
            </Button>
          }
        >
          Could not reach the warehouse API: {getErrorMessage(locationsQuery.error)}. Check your connection and retry.
        </Alert>
      )}

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 320px' },
          gap: 2,
          alignItems: 'start',
        }}
      >
        <Paper
          sx={{
            p: { xs: 1.5, sm: 3 },
            // Faint blueprint grid behind the floor plan.
            backgroundImage: `linear-gradient(${tokens.divider} 1px, transparent 1px), linear-gradient(90deg, ${tokens.divider} 1px, transparent 1px)`,
            backgroundSize: '24px 24px',
            backgroundPosition: '-1px -1px',
            backgroundColor: '#F7F8F8',
          }}
        >
          <Stack spacing={2.5}>
            {locationsQuery.isPending ? (
              <WarehouseGridSkeleton />
            ) : (
              <WarehouseGrid locations={locations} canOperate={canOperate} selectedCode={selectedCode} onSelect={handleSelect} />
            )}
            <MapLegend />
            <Typography variant="body2" color="text.secondary">
              {canOperate
                ? 'Select a free bay to load a pallet into it, or an occupied bay to see or unload its pallet.'
                : 'Select an occupied bay to see its pallet.'}
            </Typography>
          </Stack>
        </Paper>

        <Paper sx={{ p: 2.5 }}>
          <Stack spacing={2.5} divider={<Divider />}>
            {isDesktop &&
              (details ?? (
                <Box>
                  <Typography variant="h3" component="h2">
                    Selected bay
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    Select an occupied bay on the map to see its pallet here.
                  </Typography>
                </Box>
              ))}
            {hasData ? (
              <FloorSummary occupied={occupiedCount} free={freeLocations.length} />
            ) : (
              <Skeleton variant="rounded" height={72} />
            )}
            <RecentActivity />
          </Stack>
        </Paper>
      </Box>

      {!isDesktop && loadButton && (
        <Box
          sx={{
            position: 'sticky',
            bottom: 0,
            mx: { xs: -2, sm: -3 },
            px: 2,
            py: 1.5,
            bgcolor: 'background.default',
            borderTop: `1px solid ${tokens.border}`,
            zIndex: 2,
          }}
        >
          {loadButton}
        </Box>
      )}

      {!isDesktop && (
        <Drawer
          anchor="bottom"
          open={Boolean(details)}
          onClose={() => setSelectedCode(null)}
          PaperProps={{ sx: { borderRadius: '10px 10px 0 0', p: 2, pb: 3, maxHeight: '85vh' } }}
        >
          <Box aria-hidden sx={{ width: 40, height: 4, borderRadius: 2, bgcolor: tokens.border, mx: 'auto', mb: 1.5 }} />
          {details}
        </Drawer>
      )}

      <LoadDialog open={loadOpen} initialLocation={loadLocation} freeLocations={freeLocations} onClose={closeLoad} />
    </Stack>
  );
}
