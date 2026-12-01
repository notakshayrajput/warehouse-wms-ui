import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Alert, Box, Button, IconButton, Stack, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import OutboxIcon from '@mui/icons-material/Outbox';
import * as api from '../api/endpoints';
import { getErrorMessage } from '../api/errors';
import { useInvalidateWarehouse } from '../api/useInvalidateWarehouse';
import type { Location } from '../api/types';
import { fonts, tokens } from '../theme';
import { formatDateTime } from '../utils/format';
import { useToast } from './ToastProvider';
import { UnloadConfirmDialog } from './UnloadConfirmDialog';

interface BayDetailsProps {
  /** Latest polled state of the selected bay. */
  location: Location;
  canUnload: boolean;
  onClose: () => void;
}

/**
 * Selected bay: pallet facts and the unload action. Rendered in the map's side panel on desktop
 * and in a bottom sheet on phones, so it always reflects the latest poll.
 */
export function BayDetails({ location, canUnload, onClose }: BayDetailsProps) {
  const { showToast } = useToast();
  const invalidateWarehouse = useInvalidateWarehouse();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: api.unloadPallet,
    onSuccess: async (pallet) => {
      showToast(`Pallet ${pallet.pallet_number} unloaded to A1`, 'success');
      setConfirmOpen(false);
      await invalidateWarehouse();
      onClose();
    },
    onError: async (err) => {
      const message = getErrorMessage(err, 'Unload failed.');
      setError(message);
      setConfirmOpen(false);
      showToast(`Unload failed: ${message}`, 'error');
      await invalidateWarehouse();
    },
  });

  const pallet = location.pallet ?? null;
  const rows: Array<[string, string]> = pallet
    ? [
        ['Pallet number', pallet.pallet_number],
        ['Product', pallet.product_name],
        ['Quantity', pallet.quantity.toLocaleString()],
        ['Barcode', pallet.barcode],
        ['Loaded at', formatDateTime(pallet.loaded_at)],
        ['Loaded by', pallet.loaded_by ?? 'Unknown'],
      ]
    : [];

  return (
    <Box data-testid="pallet-details" aria-labelledby="pallet-details-title" role="region">
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
        <Typography id="pallet-details-title" variant="h2" component="h2" sx={{ flex: 1 }}>
          Bay{' '}
          <Box component="span" sx={{ fontFamily: fonts.display, fontWeight: 700 }}>
            {location.code}
          </Box>
        </Typography>
        <IconButton size="small" aria-label="Close bay details" onClick={onClose} disabled={mutation.isPending}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} data-testid="unload-error">
          {error}
        </Alert>
      )}

      {pallet ? (
        <>
          <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 2, rowGap: 1 }}>
            {rows.map(([label, value]) => (
              <Box key={label} sx={{ display: 'contents' }}>
                <Typography component="dt" variant="body2" color="text.secondary">
                  {label}
                </Typography>
                <Typography
                  component="dd"
                  variant="body2"
                  data-testid={`pallet-${label.toLowerCase().replace(/\s+/g, '-')}`}
                  sx={{ m: 0, fontWeight: 500, minWidth: 0, overflowWrap: 'anywhere' }}
                >
                  {value}
                </Typography>
              </Box>
            ))}
          </Box>
          {canUnload && (
            <Button
              fullWidth
              color="error"
              variant="contained"
              startIcon={<OutboxIcon />}
              onClick={() => setConfirmOpen(true)}
              disabled={mutation.isPending}
              data-testid="unload-button"
              sx={{ mt: 2.5 }}
            >
              Unload pallet
            </Button>
          )}
          <UnloadConfirmDialog
            open={confirmOpen}
            pallet={pallet}
            locationCode={location.code}
            pending={mutation.isPending}
            onConfirm={() => mutation.mutate(location.code)}
            onCancel={() => setConfirmOpen(false)}
          />
        </>
      ) : (
        <Alert severity="info" sx={{ bgcolor: tokens.freeTint, color: tokens.ink }}>
          {location.code} is free now. Its pallet was unloaded, possibly in another session.
        </Alert>
      )}
    </Box>
  );
}
