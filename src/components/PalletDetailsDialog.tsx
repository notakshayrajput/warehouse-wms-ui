import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Table,
  TableBody,
  TableCell,
  TableRow,
} from '@mui/material';
import * as api from '../api/endpoints';
import { getErrorMessage } from '../api/errors';
import { useInvalidateWarehouse } from '../api/useInvalidateWarehouse';
import type { Location } from '../api/types';
import { formatDateTime } from '../utils/format';
import { useToast } from './ToastProvider';
import { UnloadConfirmDialog } from './UnloadConfirmDialog';

interface PalletDetailsDialogProps {
  /** Latest polled state of the selected location (null when nothing is selected). */
  location: Location | null;
  canUnload: boolean;
  onClose: () => void;
}

export function PalletDetailsDialog({ location, canUnload, onClose }: PalletDetailsDialogProps) {
  const { showToast } = useToast();
  const invalidateWarehouse = useInvalidateWarehouse();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: api.unloadPallet,
    onSuccess: async (pallet) => {
      showToast(`Pallet ${pallet.pallet_number} unloaded from ${pallet.stored_location} to A1.`, 'success');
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

  const handleClose = () => {
    if (mutation.isPending) return;
    setError(null);
    onClose();
  };

  const pallet = location?.pallet ?? null;
  const rows: Array<[string, string]> = pallet
    ? [
        ['Pallet number', pallet.pallet_number],
        ['Barcode', pallet.barcode],
        ['Product', pallet.product_name],
        ['Quantity', String(pallet.quantity)],
        ['Location', pallet.location ?? '—'],
        ['Loaded at', formatDateTime(pallet.loaded_at)],
        ['Loaded by', pallet.loaded_by ?? '—'],
      ]
    : [];

  return (
    <Dialog open={Boolean(location)} onClose={handleClose} fullWidth maxWidth="xs" aria-labelledby="pallet-details-title">
      <DialogTitle id="pallet-details-title">Location {location?.code}</DialogTitle>
      <DialogContent data-testid="pallet-details">
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} data-testid="unload-error">
            {error}
          </Alert>
        )}
        {pallet ? (
          <Table size="small" aria-label="Pallet details">
            <TableBody>
              {rows.map(([label, value]) => (
                <TableRow key={label}>
                  <TableCell component="th" scope="row" sx={{ fontWeight: 600, pl: 0 }}>
                    {label}
                  </TableCell>
                  <TableCell data-testid={`pallet-${label.toLowerCase().replace(/\s+/g, '-')}`}>{value}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <Alert severity="info">This location is now free; its pallet was unloaded (possibly in another session).</Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose}>Close</Button>
        {canUnload && pallet && location && (
          <Button
            color="error"
            variant="contained"
            onClick={() => setConfirmOpen(true)}
            disabled={mutation.isPending}
            data-testid="unload-button"
          >
            Unload to A1
          </Button>
        )}
      </DialogActions>
      {pallet && location && (
        <UnloadConfirmDialog
          open={confirmOpen}
          pallet={pallet}
          locationCode={location.code}
          pending={mutation.isPending}
          onConfirm={() => mutation.mutate(location.code)}
          onCancel={() => setConfirmOpen(false)}
        />
      )}
    </Dialog>
  );
}
