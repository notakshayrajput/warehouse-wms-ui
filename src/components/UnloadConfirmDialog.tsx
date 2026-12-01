import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material';
import type { Pallet } from '../api/types';

interface UnloadConfirmDialogProps {
  open: boolean;
  pallet: Pallet;
  locationCode: string;
  pending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Unload removes the pallet from stock, so we ask before doing it. */
export function UnloadConfirmDialog({ open, pallet, locationCode, pending, onConfirm, onCancel }: UnloadConfirmDialogProps) {
  return (
    <Dialog open={open} onClose={pending ? undefined : onCancel} aria-labelledby="unload-confirm-title" maxWidth="xs">
      <DialogTitle id="unload-confirm-title">Unload pallet {pallet.pallet_number}?</DialogTitle>
      <DialogContent>
        <DialogContentText>
          The shuttle brings it from {locationCode} to transfer point A1 and it leaves stock ({pallet.quantity.toLocaleString()}{' '}
          of {pallet.product_name}). To store it again, load it as a new pallet.
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button color="error" variant="contained" onClick={onConfirm} disabled={pending} data-testid="unload-confirm">
          {pending ? 'Unloading…' : 'Unload pallet'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
