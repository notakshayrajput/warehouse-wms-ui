import { useState, type SelectHTMLAttributes } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Button,
  NativeSelect,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import * as api from '../api/endpoints';
import { getErrorMessage } from '../api/errors';
import { queryKeys } from '../api/queryKeys';
import { ROLES, type Role, type User } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ROLE_LABEL } from '../components/RoleChip';
import { StatusChip } from '../components/StatusChip';
import { TableSkeleton } from '../components/TableSkeleton';
import { ResetPasswordDialog } from '../components/ResetPasswordDialog';
import { useToast } from '../components/ToastProvider';
import { UserFormDialog } from '../components/UserFormDialog';
import { formatDateTime } from '../utils/format';

/** A change that needs confirmation before it is sent to the API. */
type PendingChange =
  | { kind: 'role'; user: User; role: Role }
  | { kind: 'deactivate'; user: User }
  | { kind: 'reactivate'; user: User };

function describe(change: PendingChange): { title: string; message: string; confirmLabel: string; destructive: boolean } {
  const name = change.user.username;
  switch (change.kind) {
    case 'role':
      return {
        title: `Change role of ${name}?`,
        message: `${name} changes from ${ROLE_LABEL[change.user.role]} to ${ROLE_LABEL[change.role]}. The new permissions apply from their next request.`,
        confirmLabel: 'Change role',
        destructive: false,
      };
    case 'deactivate':
      return {
        title: `Deactivate ${name}?`,
        message: `${name} will be signed out and can no longer log in. Their history is kept and access can be restored later.`,
        confirmLabel: 'Deactivate user',
        destructive: true,
      };
    case 'reactivate':
      return {
        title: `Reactivate ${name}?`,
        message: `${name} will be able to log in again with their existing password.`,
        confirmLabel: 'Reactivate user',
        destructive: false,
      };
  }
}

async function applyChange(change: PendingChange): Promise<void> {
  if (change.kind === 'role') await api.updateUser(change.user.id, { role: change.role });
  else if (change.kind === 'deactivate') await api.deactivateUser(change.user.id);
  else await api.updateUser(change.user.id, { is_active: true });
}

export function UsersPage() {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [createOpen, setCreateOpen] = useState(false);
  const [resetUser, setResetUser] = useState<User | null>(null);
  const [pending, setPending] = useState<PendingChange | null>(null);

  const usersQuery = useQuery({ queryKey: queryKeys.users, queryFn: api.fetchUsers });

  const mutation = useMutation({
    mutationFn: applyChange,
    onSuccess: async (_, change) => {
      showToast(`${change.user.username} updated`, 'success');
      setPending(null);
      await queryClient.invalidateQueries({ queryKey: queryKeys.users });
    },
    onError: (error) => {
      showToast(getErrorMessage(error, 'Update failed.'), 'error');
      setPending(null);
    },
  });

  const users = usersQuery.data ?? [];
  const dialog = pending ? describe(pending) : null;

  return (
    <Stack spacing={2}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
        <Typography variant="h1">Users</Typography>
        <Button variant="contained" startIcon={<PersonAddIcon />} onClick={() => setCreateOpen(true)} data-testid="user-create-button">
          Create user
        </Button>
      </Stack>

      {usersQuery.isError && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => void usersQuery.refetch()}>
              Retry
            </Button>
          }
        >
          {getErrorMessage(usersQuery.error)}
        </Alert>
      )}

      <Paper sx={{ overflow: 'hidden' }}>
        {usersQuery.isPending ? (
          <TableSkeleton />
        ) : (
          <TableContainer sx={{ overflowX: 'auto' }}>
            <Table size="small" aria-label="Users" data-testid="users-table">
              <TableHead>
                <TableRow>
                  <TableCell>Username</TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Last login</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <TableRow key={u.id} hover data-testid={`user-row-${u.username}`} sx={{ '& td': { color: u.is_active ? undefined : 'text.secondary' } }}>
                      <TableCell sx={{ fontWeight: 600 }}>
                        {u.username}
                        {isSelf && (
                          <Typography component="span" variant="body2" color="text.secondary">
                            {' '}
                            (you)
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>{[u.first_name, u.last_name].filter(Boolean).join(' ') || '—'}</TableCell>
                      <TableCell>
                        <NativeSelect
                          sx={{ minWidth: 128 }}
                          value={u.role}
                          disabled={isSelf || mutation.isPending}
                          onChange={(e) => setPending({ kind: 'role', user: u, role: e.target.value as Role })}
                          inputProps={
                            {
                              'aria-label': `Role of ${u.username}`,
                              'data-testid': `user-role-select-${u.username}`,
                            } as SelectHTMLAttributes<HTMLSelectElement>
                          }
                        >
                          {ROLES.map((role) => (
                            <option key={role} value={role}>
                              {ROLE_LABEL[role]}
                            </option>
                          ))}
                        </NativeSelect>
                      </TableCell>
                      <TableCell>
                        <StatusChip
                          testId={`user-status-${u.username}`}
                          label={u.is_active ? 'Active' : 'Deactivated'}
                          tone={u.is_active ? 'free' : 'neutral'}
                        />
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDateTime(u.last_login)}</TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        <Button size="small" onClick={() => setResetUser(u)} data-testid={`user-reset-password-${u.username}`}>
                          Reset password
                        </Button>
                        {u.is_active ? (
                          <Button
                            size="small"
                            color="error"
                            disabled={isSelf}
                            onClick={() => setPending({ kind: 'deactivate', user: u })}
                            data-testid={`user-deactivate-${u.username}`}
                          >
                            Deactivate user
                          </Button>
                        ) : (
                          <Button
                            size="small"
                            onClick={() => setPending({ kind: 'reactivate', user: u })}
                            data-testid={`user-reactivate-${u.username}`}
                          >
                            Reactivate
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      <UserFormDialog open={createOpen} onClose={() => setCreateOpen(false)} />
      <ResetPasswordDialog user={resetUser} onClose={() => setResetUser(null)} />
      {dialog && pending && (
        <ConfirmDialog
          open
          title={dialog.title}
          message={dialog.message}
          confirmLabel={dialog.confirmLabel}
          destructive={dialog.destructive}
          pending={mutation.isPending}
          onConfirm={() => mutation.mutate(pending)}
          onCancel={() => setPending(null)}
        />
      )}
    </Stack>
  );
}
