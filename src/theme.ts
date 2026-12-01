import { alpha, createTheme } from '@mui/material/styles';

/**
 * Design tokens for the "painted floor plan" direction: concrete floor, painted-steel ink,
 * blue racking, hazard tape around the transfer bay. Everything outside the map stays quiet.
 */
export const tokens = {
  concrete: '#E8EBE9',
  surface: '#FFFFFF',
  ink: '#17232D',
  inkSoft: '#22313D',
  rackingBlue: '#1F4E8C',
  hazardYellow: '#F2C300',
  freeGreen: '#1B7F47',
  freeTint: '#E2F3E8',
  /** Darker green for small text on the free tint (the brand green is only 4.4:1 there). */
  freeText: '#14633A',
  occupiedRed: '#B42828',
  occupiedTint: '#FBE3E1',
  amber: '#B26A00',
  muted: '#5B6872',
  border: '#CBD2D6',
  divider: '#DDE2E5',
} as const;

export const fonts = {
  display: '"Barlow Semi Condensed", "Arial Narrow", system-ui, sans-serif',
  body: 'Barlow, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
} as const;

/** Map state colours (shared by the map, legend and chart so they always agree). */
export const stateColors = {
  free: { main: tokens.freeGreen, bg: tokens.freeTint, border: tokens.freeGreen, text: tokens.freeText },
  occupied: { main: tokens.occupiedRed, bg: tokens.occupiedTint, border: tokens.occupiedRed, text: tokens.occupiedRed },
  transfer: { main: tokens.ink, bg: tokens.hazardYellow, border: tokens.ink, text: tokens.ink },
} as const;

/** Yellow-and-ink hazard tape, used only for transfer point A1. */
export const hazardStripes = `repeating-linear-gradient(-45deg, ${tokens.hazardYellow} 0 10px, ${tokens.ink} 10px 20px)`;

const focusRing = {
  outline: `3px solid ${tokens.rackingBlue}`,
  outlineOffset: 2,
} as const;

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: tokens.rackingBlue, contrastText: '#FFFFFF' },
    secondary: { main: tokens.ink },
    success: { main: tokens.freeGreen },
    error: { main: tokens.occupiedRed },
    warning: { main: tokens.amber },
    text: { primary: tokens.ink, secondary: tokens.muted },
    divider: tokens.divider,
    background: { default: tokens.concrete, paper: tokens.surface },
  },
  shape: { borderRadius: 6 },
  typography: {
    fontFamily: fonts.body,
    fontSize: 14,
    h1: { fontFamily: fonts.display, fontSize: '1.625rem', fontWeight: 700, lineHeight: 1.2, letterSpacing: 0 },
    h2: { fontFamily: fonts.display, fontSize: '1.25rem', fontWeight: 600, lineHeight: 1.3, letterSpacing: 0 },
    h3: { fontFamily: fonts.display, fontSize: '1rem', fontWeight: 600, lineHeight: 1.4, letterSpacing: 0 },
    body1: { fontSize: '1rem', lineHeight: 1.5 },
    body2: { fontSize: '0.875rem', lineHeight: 1.45 },
    caption: { fontSize: '0.8125rem', lineHeight: 1.4 },
    button: { textTransform: 'none', fontWeight: 600, fontSize: '0.875rem', letterSpacing: 0 },
    overline: { textTransform: 'none', fontSize: '0.8125rem', fontWeight: 500, letterSpacing: 0, lineHeight: 1.4 },
  },
  components: {
    MuiUseMediaQuery: { defaultProps: { noSsr: true } },
    MuiCssBaseline: {
      styleOverrides: {
        body: { fontVariantNumeric: 'tabular-nums', WebkitFontSmoothing: 'antialiased' },
        ':focus-visible': focusRing,
        '@media (prefers-reduced-motion: reduce)': {
          '*, *::before, *::after': { animationDuration: '0.01ms !important', transitionDuration: '0.01ms !important' },
        },
      },
    },
    MuiButtonBase: {
      defaultProps: { disableRipple: false },
      styleOverrides: { root: { '&.Mui-focusVisible': focusRing } },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 6,
          minHeight: 40,
          paddingInline: 16,
          '@media (pointer: coarse)': { minHeight: 44 },
        },
        sizeSmall: { minHeight: 32, paddingInline: 10, '@media (pointer: coarse)': { minHeight: 40 } },
        sizeLarge: { minHeight: 48, fontSize: '1rem' },
      },
    },
    MuiIconButton: {
      styleOverrides: { root: { borderRadius: 6, '@media (pointer: coarse)': { minWidth: 44, minHeight: 44 } } },
    },
    MuiPaper: {
      defaultProps: { variant: 'outlined', elevation: 0 },
      styleOverrides: {
        root: { backgroundImage: 'none' },
        outlined: { borderColor: tokens.border, borderRadius: 10 },
      },
    },
    MuiAppBar: { defaultProps: { elevation: 0, variant: 'elevation' }, styleOverrides: { root: { borderRadius: 0 } } },
    MuiDialog: {
      styleOverrides: { paper: { borderRadius: 10, border: 'none', boxShadow: '0 12px 32px rgba(23,35,45,0.24)' } },
    },
    MuiDialogTitle: {
      styleOverrides: { root: { fontFamily: fonts.display, fontWeight: 600, fontSize: '1.25rem', padding: '20px 24px 8px' } },
    },
    MuiDialogActions: { styleOverrides: { root: { padding: '16px 24px', gap: 8 } } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          backgroundColor: tokens.surface,
          '& .MuiOutlinedInput-notchedOutline': { borderColor: tokens.border },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { borderColor: tokens.divider, padding: '8px 12px', fontSize: '0.875rem' },
        head: {
          fontWeight: 600,
          fontSize: '0.8125rem',
          color: tokens.muted,
          backgroundColor: '#F4F6F5',
          whiteSpace: 'nowrap',
        },
        sizeSmall: { padding: '6px 12px' },
      },
    },
    MuiTableRow: {
      styleOverrides: { root: { '&.MuiTableRow-hover:hover': { backgroundColor: alpha(tokens.rackingBlue, 0.04) } } },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 6, fontWeight: 600 },
        sizeSmall: { height: 24, fontSize: '0.8125rem' },
      },
    },
    MuiAlert: { styleOverrides: { root: { borderRadius: 6, alignItems: 'center' } } },
    MuiLinearProgress: { styleOverrides: { root: { borderRadius: 6 }, bar: { borderRadius: 6 } } },
    MuiTooltip: { styleOverrides: { tooltip: { backgroundColor: tokens.ink, fontSize: '0.8125rem' } } },
    MuiSkeleton: { styleOverrides: { root: { backgroundColor: alpha(tokens.ink, 0.08) } } },
  },
});
