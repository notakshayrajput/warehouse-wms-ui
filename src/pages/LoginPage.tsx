import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Alert, Box, Button, Stack, TextField, Typography } from '@mui/material';
import { getErrorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { FloorMotif } from '../components/BrandMark';
import { fonts, tokens } from '../theme';

const COLUMNS = ['A', 'B', 'C', 'D', 'E'];

/** Decorative 5x5 floor plan with rulers for the ink panel. */
function LoginMotif() {
  return (
    <Box aria-hidden sx={{ display: 'grid', gridTemplateColumns: '20px repeat(5, 56px)', gap: 1, color: '#8C9AA4' }}>
      <Box />
      {COLUMNS.map((c) => (
        <Box key={c} sx={{ textAlign: 'center', fontFamily: fonts.display, fontWeight: 600 }}>
          {c}
        </Box>
      ))}
      <Box sx={{ display: 'grid', gridTemplateRows: 'repeat(5, 56px)', gap: 1, fontFamily: fonts.display, fontWeight: 600 }}>
        {[1, 2, 3, 4, 5].map((r) => (
          <Box key={r} sx={{ display: 'grid', placeItems: 'center' }}>
            {r}
          </Box>
        ))}
      </Box>
      <Box sx={{ gridColumn: '2 / -1' }}>
        <FloorMotif
          size={56 * 5 + 8 * 4}
          bay={(i) =>
            i === 0 ? 'hazard' : [2, 4, 7, 11, 13, 16, 19, 23].includes(i) ? 'rgba(180,40,40,0.8)' : 'rgba(27,127,71,0.45)'
          }
        />
      </Box>
    </Box>
  );
}

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/';
  if (user) return <Navigate to={redirectTo} replace />;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!username.trim() || !password) {
      setError('Enter your username and password.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await login(username.trim(), password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Sign in failed. Try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: { xs: '1fr', md: '5fr 6fr' }, bgcolor: 'background.paper' }}>
      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'space-between',
          bgcolor: tokens.ink,
          color: '#fff',
          p: 6,
        }}
      >
        <Typography sx={{ fontFamily: fonts.display, fontWeight: 700, fontSize: '1.25rem' }}>Shuttle WMS</Typography>
        <Box sx={{ alignSelf: 'center' }}>
          <LoginMotif />
        </Box>
        <Typography sx={{ color: '#C5CED4', maxWidth: 380 }}>
          See which bays are free, and load or unload a pallet in two taps.
        </Typography>
      </Box>

      <Box sx={{ display: 'grid', placeItems: 'center', p: { xs: 3, sm: 6 }, bgcolor: { xs: 'background.default', md: 'background.paper' } }}>
        <Box component="form" onSubmit={handleSubmit} noValidate sx={{ width: '100%', maxWidth: 360 }}>
          <Stack spacing={2.5}>
            <Stack spacing={1.5} sx={{ display: { md: 'none' } }}>
              <FloorMotif size={40} />
              <Typography sx={{ fontFamily: fonts.display, fontWeight: 700, fontSize: '1.25rem' }}>Shuttle WMS</Typography>
            </Stack>
            <Box>
              <Typography variant="h1" sx={{ fontSize: '2.125rem' }}>
                Sign in
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Use the account your warehouse admin gave you.
              </Typography>
            </Box>
            {error && (
              <Alert severity="error" data-testid="login-error" role="alert">
                {error}
              </Alert>
            )}
            <TextField
              label="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoFocus
              required
              fullWidth
              inputProps={{ 'data-testid': 'login-username' }}
            />
            <TextField
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              fullWidth
              inputProps={{ 'data-testid': 'login-password' }}
            />
            <Button type="submit" variant="contained" size="large" fullWidth disabled={submitting} data-testid="login-submit">
              {submitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </Stack>
        </Box>
      </Box>
    </Box>
  );
}
