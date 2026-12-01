import { useEffect, useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Stack, TextField } from '@mui/material';
import * as api from '../api/endpoints';
import { getErrorMessage } from '../api/errors';
import type { User } from '../api/types';
import { validatePassword } from '../api/validation';
import { useToast } from './ToastProvider';

export function ResetPasswordDialog({ user, onClose }: { user: User | null; onClose: () => void }) {
  const { showToast } = useToast();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPassword('');
    setError(null);
  }, [user]);

  const mutation = useMutation({
    mutationFn: (vars: { id: number; password: string }) => api.setUserPassword(vars.id, vars.password),
    onSuccess: () => {
      showToast(`Password reset for ${user?.username}. Their existing sessions were signed out.`, 'success');
      onClose();
    },
    onError: (err) => {
      const message = getErrorMessage(err, 'Could not reset password.');
      setError(message);
      showToast(message, 'error');
    },
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!user) return;
    const validationError = validatePassword(password);
    setError(validationError ?? null);
    if (!validationError) mutation.mutate({ id: user.id, password });
  };

  return (
    <Dialog open={Boolean(user)} onClose={mutation.isPending ? undefined : onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle>Reset password for {user?.username}</DialogTitle>
        <DialogContent>
          <Stack spacing={2}>
            <DialogContentText>The user&apos;s active sessions are signed out when the password changes.</DialogContentText>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="New password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              helperText="12-128 characters, no spaces."
              autoComplete="new-password"
              autoFocus
              inputProps={{ 'data-testid': 'reset-password-input' }}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={mutation.isPending} data-testid="reset-password-submit">
            Reset password
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
