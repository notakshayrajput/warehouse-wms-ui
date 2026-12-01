import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert, Box, Button, Chip, Paper, Skeleton, Stack, Typography } from '@mui/material';
import AddBoxIcon from '@mui/icons-material/AddBox';
import * as api from '../api/endpoints';
import { getErrorMessage } from '../api/errors';
import { queryKeys } from '../api/queryKeys';
import type { Location } from '../api/types';
import { OPERATOR_ROLES, useAuth } from '../auth/AuthContext';
import { LoadDialog } from '../components/LoadDialog';
import { MapLegend } from '../components/MapLegend';
import { PalletDetailsDialog } from '../components/PalletDetailsDialog';
import { WarehouseGrid } from '../components/WarehouseGrid';
import { formatTime } from '../utils/format';

/** Polling keeps other sessions' changes visible within the 5s requirement. */
const MAP_POLL_MS = 3000;

export function MapPage() {
  const { hasRole } = useAuth();
  const canOperate = hasRole(...OPERATOR_ROLES);

  const locationsQuery = useQuery({
    queryKey: queryKeys.locations,
    queryFn: api.fetchLocations,
    refetchInterval: MAP_POLL_MS,
  });
  const locations = useMemo(() => locationsQuery.data ?? [], [locationsQuery.data]);

  const [detailsCode, setDetailsCode] = useState<string | null>(null);
  const [loadOpen, setLoadOpen] = useState(false);
  const [loadLocation, setLoadLocation] = useState('');

  const freeLocations = useMemo(
    () => locations.filter((l) => !l.is_transfer_point && !l.occupied).map((l) => l.code),
    [locations],
  );
  const occupiedCount = locations.filter((l) => l.occupied).length;
  // Look up the selected location in the latest poll so the details dialog never shows stale data.
  const detailsLocation = detailsCode ? (locations.find((l) => l.code === detailsCode) ?? null) : null;

  const handleSelect = (location: Location) => {
    if (location.is_transfer_point) return;
    if (location.occupied) setDetailsCode(location.code);
    else if (canOperate) openLoad(location.code);
  };

  const openLoad = (code = '') => {
    setLoadLocation(code);
    setLoadOpen(true);
  };

  return (
    <Stack spacing={2}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} justifyContent="space-between" alignItems={{ sm: 'center' }}>
        <Box>
          <Typography variant="h1">Warehouse map</Typography>
          <Typography variant="body2" color="text.secondary" data-testid="last-updated" aria-live="polite">
            {locationsQuery.dataUpdatedAt
              ? `Last updated ${formatTime(locationsQuery.dataUpdatedAt)} · refreshes every ${MAP_POLL_MS / 1000}s`
              : 'Loading…'}
          </Typography>
        </Box>
        {canOperate && (
          <Button
            variant="contained"
            startIcon={<AddBoxIcon />}
            onClick={() => openLoad()}
            disabled={freeLocations.length === 0}
            data-testid="load-button"
          >
            Load pallet
          </Button>
        )}
      </Stack>

      {locationsQuery.isError && (
        <Alert severity="error">
          Could not load the map: {getErrorMessage(locationsQuery.error)}
          {locations.length > 0 && ' Showing the last known state.'}
        </Alert>
      )}

      <Paper sx={{ p: { xs: 1.5, sm: 2 } }}>
        <Stack spacing={2}>
          {locations.length > 0 && (
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              <Chip color="success" variant="outlined" label={`${freeLocations.length} free`} data-testid="map-free-count" />
              <Chip color="error" variant="outlined" label={`${occupiedCount} occupied`} data-testid="map-occupied-count" />
              <Chip variant="outlined" label="24 storage + A1 transfer" />
            </Stack>
          )}
          {locationsQuery.isPending ? (
            <Skeleton variant="rounded" sx={{ width: '100%', maxWidth: 640, aspectRatio: '1 / 1', height: 'auto' }} />
          ) : (
            <WarehouseGrid locations={locations} canOperate={canOperate} onSelect={handleSelect} />
          )}
          <MapLegend />
          <Typography variant="caption" color="text.secondary">
            {canOperate
              ? 'Select a free location to load a pallet into it, or an occupied location to view or unload its pallet.'
              : 'Select an occupied location to view its pallet details.'}
          </Typography>
        </Stack>
      </Paper>

      <LoadDialog
        open={loadOpen}
        initialLocation={loadLocation}
        freeLocations={freeLocations}
        onClose={() => setLoadOpen(false)}
      />
      <PalletDetailsDialog location={detailsLocation} canUnload={canOperate} onClose={() => setDetailsCode(null)} />
    </Stack>
  );
}
