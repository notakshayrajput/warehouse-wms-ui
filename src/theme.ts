import { createTheme } from '@mui/material/styles';

/** Map state colours (also used by the legend and chart, so they stay in sync). */
export const stateColors = {
  free: { main: '#2e7d32', bg: '#e8f5e9', border: '#66bb6a' },
  occupied: { main: '#c62828', bg: '#ffebee', border: '#ef5350' },
  transfer: { main: '#1565c0', bg: '#e3f2fd', border: '#1e88e5' },
} as const;

export const theme = createTheme({
  palette: {
    primary: { main: '#1565c0' },
    secondary: { main: '#455a64' },
    success: { main: stateColors.free.main },
    error: { main: stateColors.occupied.main },
    background: { default: '#f4f6f8' },
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    h1: { fontSize: '1.6rem', fontWeight: 600 },
    h2: { fontSize: '1.25rem', fontWeight: 600 },
  },
  components: {
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiPaper: { defaultProps: { variant: 'outlined' } },
    MuiAppBar: { defaultProps: { elevation: 0 } },
  },
});
