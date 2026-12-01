import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField } from '@mui/material';
import * as api from '../api/endpoints';
import { getErrorMessage } from '../api/errors';
import { queryKeys } from '../api/queryKeys';
import { ROLES, type Role } from '../api/types';
import { validatePassword, validateUsername } from '../api/validation';
import { useToast } from './ToastProvider';
import { ROLE_LABEL } from './RoleChip';

interface FormState {
  username: string;
  password: string;
  role: Role;
  first_name: string;
  last_name: string;
}

const EMPTY: FormState = { username: '', password: '', role: 'TECHNICIAN', first_name: '', last_name: '' };

export function UserFormDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm(EMPTY);
      setErrors({});
      setApiError(null);
    }
  }, [open]);

  const mutation = useMutation({
    mutationFn: api.createUser,
    onSuccess: async (user) => {
      showToast(`User ${user.username} created as ${user.role}.`, 'success');
      await queryClient.invalidateQueries({ queryKey: queryKeys.users });
      onClose();
    },
    onError: (error) => {
      const message = getErrorMessage(error, 'Could not create user.');
      setApiError(message);
      showToast(message, 'error');
    },
  });

  const set = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors = { username: validateUsername(form.username), password: validatePassword(form.password) };
    setErrors(nextErrors);
    setApiError(null);
    if (nextErrors.username || nextErrors.password) return;
    mutation.mutate({
      username: form.username.trim(),
      password: form.password,
      role: form.role,
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
    });
  };

  return (
    <Dialog open={open} onClose={mutation.isPending ? undefined : onClose} fullWidth maxWidth="xs" aria-labelledby="user-form-title">
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle id="user-form-title">Create user</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {apiError && (
              <Alert severity="error" data-testid="user-error">
                {apiError}
              </Alert>
            )}
            <TextField
              label="Username"
              value={form.username}
              onChange={(e) => set('username', e.target.value)}
              error={Boolean(errors.username)}
              helperText={errors.username}
              required
              autoFocus
              autoComplete="off"
              inputProps={{ 'data-testid': 'user-username' }}
            />
            <TextField
              label="Password"
              type="password"
              value={form.password}
              onChange={(e) => set('password', e.target.value)}
              error={Boolean(errors.password)}
              helperText={errors.password ?? '12-128 characters, no spaces.'}
              required
              autoComplete="new-password"
              inputProps={{ 'data-testid': 'user-password' }}
            />
            <TextField
              select
              label="Role"
              value={form.role}
              onChange={(e) => set('role', e.target.value as Role)}
              SelectProps={{ native: true }}
              inputProps={{ 'data-testid': 'user-role' }}
            >
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABEL[role]}
                </option>
              ))}
            </TextField>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField label="First name" value={form.first_name} onChange={(e) => set('first_name', e.target.value)} fullWidth />
              <TextField label="Last name" value={form.last_name} onChange={(e) => set('last_name', e.target.value)} fullWidth />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={mutation.isPending} data-testid="user-submit">
            {mutation.isPending ? 'Creating…' : 'Create user'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
