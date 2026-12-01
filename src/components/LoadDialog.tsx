import { useEffect, useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import * as api from '../api/endpoints';
import { getErrorMessage } from '../api/errors';
import { useInvalidateWarehouse } from '../api/useInvalidateWarehouse';
import { toLoadRequest, validateLoadForm, type FieldErrors, type LoadForm } from '../api/validation';
import { useToast } from './ToastProvider';

interface LoadDialogProps {
  open: boolean;
  /** Location to prefill (when opened from a free cell). */
  initialLocation: string;
  freeLocations: string[];
  onClose: () => void;
}

const EMPTY_FORM: LoadForm = { pallet_number: '', barcode: '', product_name: '', quantity: '', location: '' };

/** Load = palletize at A1 and shuttle to the chosen free storage location. */
export function LoadDialog({ open, initialLocation, freeLocations, onClose }: LoadDialogProps) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const { showToast } = useToast();
  const invalidateWarehouse = useInvalidateWarehouse();

  const [form, setForm] = useState<LoadForm>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<LoadForm>>({});
  const [apiError, setApiError] = useState<string | null>(null);

  // Reset the form each time the dialog opens.
  useEffect(() => {
    if (open) {
      setForm({ ...EMPTY_FORM, location: initialLocation });
      setFieldErrors({});
      setApiError(null);
    }
  }, [open, initialLocation]);

  const mutation = useMutation({
    mutationFn: api.loadPallet,
    onSuccess: async (pallet) => {
      showToast(`Pallet ${pallet.pallet_number} loaded into ${pallet.location ?? pallet.stored_location}`, 'success');
      await invalidateWarehouse();
      onClose();
    },
    onError: async (error) => {
      const message = getErrorMessage(error, 'Load failed.');
      setApiError(message);
      showToast(`Load failed: ${message}`, 'error');
      // The map may be stale (e.g. someone else just filled the location): refresh it.
      await invalidateWarehouse();
    },
  });

  // Keep the current selection listed even if it stopped being free, so the API can explain the conflict.
  const locationOptions = form.location && !freeLocations.includes(form.location)
    ? [form.location, ...freeLocations]
    : freeLocations;

  const setField = (field: keyof LoadForm) => (value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const errors = validateLoadForm(form);
    setFieldErrors(errors);
    setApiError(null);
    if (Object.keys(errors).length > 0) return;
    mutation.mutate(toLoadRequest(form));
  };

  const pending = mutation.isPending;

  return (
    <Dialog
      open={open}
      onClose={pending ? undefined : onClose}
      fullScreen={fullScreen}
      fullWidth
      maxWidth="sm"
      aria-labelledby="load-dialog-title"
      data-testid="load-dialog"
    >
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle id="load-dialog-title">Load pallet</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              The pallet is made up at transfer point A1, then the shuttle moves it to the bay you choose.
            </Typography>
            {apiError && (
              <Alert severity="error" data-testid="load-error" role="alert">
                {apiError}
              </Alert>
            )}
            <TextField
              label="Pallet number"
              value={form.pallet_number}
              onChange={(e) => setField('pallet_number')(e.target.value)}
              error={Boolean(fieldErrors.pallet_number)}
              helperText={fieldErrors.pallet_number ?? 'Letters, digits, "-" or "_"; stored in upper case.'}
              required
              autoFocus
              inputProps={{ 'data-testid': 'load-pallet-number', maxLength: 32 }}
            />
            <TextField
              label="Barcode"
              value={form.barcode}
              onChange={(e) => setField('barcode')(e.target.value)}
              error={Boolean(fieldErrors.barcode)}
              helperText={fieldErrors.barcode ?? '4-64 letters, digits or "-".'}
              required
              inputProps={{ 'data-testid': 'load-barcode', maxLength: 64 }}
            />
            <TextField
              label="Product name"
              value={form.product_name}
              onChange={(e) => setField('product_name')(e.target.value)}
              error={Boolean(fieldErrors.product_name)}
              helperText={fieldErrors.product_name}
              required
              inputProps={{ 'data-testid': 'load-product', maxLength: 100 }}
            />
            <TextField
              label="Quantity"
              type="number"
              value={form.quantity}
              onChange={(e) => setField('quantity')(e.target.value)}
              error={Boolean(fieldErrors.quantity)}
              helperText={fieldErrors.quantity ?? 'Whole number, 1-100000.'}
              required
              inputProps={{ 'data-testid': 'load-quantity', min: 1, max: 100000, step: 1, inputMode: 'numeric' }}
            />
            <TextField
              select
              label="Destination bay"
              value={form.location}
              onChange={(e) => setField('location')(e.target.value)}
              error={Boolean(fieldErrors.location)}
              helperText={fieldErrors.location ?? `${freeLocations.length} free ${freeLocations.length === 1 ? 'bay' : 'bays'}`}
              required
              SelectProps={{ native: true }}
              InputLabelProps={{ shrink: true }}
              inputProps={{ 'data-testid': 'load-location' }}
            >
              <option value="">Choose a free bay…</option>
              {locationOptions.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={pending} data-testid="load-submit">
            {pending ? 'Loading…' : 'Load pallet'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
