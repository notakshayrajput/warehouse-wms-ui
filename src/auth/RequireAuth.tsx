import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Alert, Box, Button, CircularProgress, Stack } from '@mui/material';
import { useAuth } from './AuthContext';

/** Redirects to /login when there is no session; remembers where the user was going. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, initializing, restoreError, retryRestore, logout } = useAuth();
  const location = useLocation();

  if (initializing) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
        <CircularProgress aria-label="Loading session" />
      </Box>
    );
  }
  if (!user && restoreError) {
    // The saved session may still be valid (e.g. the hosted API is waking up), so offer a retry.
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '100vh', p: 2 }}>
        <Stack spacing={2} sx={{ maxWidth: 420 }} data-testid="session-restore-error">
          <Alert severity="warning">Could not check your saved session. {restoreError}</Alert>
          <Stack direction="row" spacing={1}>
            <Button variant="contained" onClick={retryRestore}>
              Retry
            </Button>
            <Button onClick={() => void logout()}>Sign in again</Button>
          </Stack>
        </Stack>
      </Box>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}
