import { useState, type ReactNode } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Box,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import GridViewIcon from '@mui/icons-material/GridView';
import InventoryIcon from '@mui/icons-material/Inventory2';
import PrecisionManufacturingIcon from '@mui/icons-material/PrecisionManufacturing';
import InsightsIcon from '@mui/icons-material/Insights';
import GroupIcon from '@mui/icons-material/Group';
import LogoutIcon from '@mui/icons-material/Logout';
import type { Role } from '../api/types';
import { ADMIN_ROLES, DASHBOARD_ROLES, useAuth } from '../auth/AuthContext';
import { tokens } from '../theme';
import { BrandMark } from './BrandMark';
import { RoleChip } from './RoleChip';

const RAIL_WIDTH = 232;

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  roles?: Role[]; // undefined = every authenticated user
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Map', icon: <GridViewIcon /> },
  { to: '/pallets', label: 'Pallets', icon: <InventoryIcon /> },
  { to: '/shuttle', label: 'Shuttle', icon: <PrecisionManufacturingIcon /> },
  { to: '/dashboard', label: 'Dashboard', icon: <InsightsIcon />, roles: DASHBOARD_ROLES },
  { to: '/users', label: 'Users', icon: <GroupIcon />, roles: ADMIN_ROLES },
];

const railText = '#C5CED4';

/** Ink navigation rail from `md` up; a top app bar with a menu drawer on phones. */
export function AppLayout() {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const visibleItems = NAV_ITEMS.filter((item) => !item.roles || hasRole(...item.roles));

  const logoutButton = (
    <Tooltip title="Sign out">
      <IconButton aria-label="Sign out" data-testid="logout" onClick={handleLogout} sx={{ color: 'inherit' }}>
        <LogoutIcon fontSize="small" />
      </IconButton>
    </Tooltip>
  );

  const rail = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: tokens.ink, color: railText }}>
      <Box sx={{ px: 2.5, py: 2.5 }}>
        <BrandMark />
      </Box>
      <Box component="nav" aria-label="Main navigation" sx={{ flex: 1 }}>
        <List disablePadding>
          {visibleItems.map((item) => (
            <ListItemButton
              key={item.to}
              component={NavLink}
              to={item.to}
              end={item.to === '/'}
              data-testid={`nav-${item.to === '/' ? 'map' : item.to.slice(1)}`}
              onClick={() => setMobileOpen(false)}
              sx={{
                minHeight: 44,
                px: 2.5,
                color: railText,
                borderLeft: '4px solid transparent',
                '&:hover': { bgcolor: 'rgba(255,255,255,0.06)', color: '#fff' },
                '&.active': { bgcolor: tokens.inkSoft, color: '#fff', borderLeftColor: '#5C8FD6' },
                '&.active .MuiListItemIcon-root': { color: '#fff' },
                '&.Mui-focusVisible': { outline: '3px solid #7FA8E0', outlineOffset: -3 },
              }}
            >
              <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} primaryTypographyProps={{ fontWeight: 500, fontSize: '0.9375rem' }} />
            </ListItemButton>
          ))}
        </List>
      </Box>
      {isDesktop && user && (
        <Stack direction="row" alignItems="center" spacing={1} sx={{ px: 2.5, py: 2, borderTop: '1px solid rgba(255,255,255,0.12)' }}>
          <Box data-testid="current-user" sx={{ flex: 1, minWidth: 0 }}>
            <Typography noWrap sx={{ color: '#fff', fontWeight: 600, fontSize: '0.9375rem' }} title={user.username}>
              {user.username}
            </Typography>
            <RoleChip role={user.role} onDark />
          </Box>
          {logoutButton}
        </Stack>
      )}
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {!isDesktop && (
        <AppBar position="fixed" sx={{ bgcolor: tokens.ink, color: '#fff', zIndex: (t) => t.zIndex.drawer + 1 }}>
          <Toolbar sx={{ gap: 1, minHeight: 56 }}>
            <IconButton
              color="inherit"
              edge="start"
              aria-label="Open navigation"
              data-testid="nav-toggle"
              onClick={() => setMobileOpen(true)}
            >
              <MenuIcon />
            </IconButton>
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <BrandMark compact />
            </Box>
            {user && (
              <Box data-testid="current-user" sx={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography noWrap sx={{ fontSize: '0.875rem', fontWeight: 600, display: { xs: 'none', sm: 'block' } }}>
                  {user.username}
                </Typography>
                <Box component="span" sx={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', display: { sm: 'none' } }}>
                  {user.username}
                </Box>
                <RoleChip role={user.role} onDark />
              </Box>
            )}
            {logoutButton}
          </Toolbar>
        </AppBar>
      )}

      <Box component="aside" sx={{ width: { md: RAIL_WIDTH }, flexShrink: { md: 0 } }}>
        <Drawer
          variant={isDesktop ? 'permanent' : 'temporary'}
          open={isDesktop || mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{ '& .MuiDrawer-paper': { width: RAIL_WIDTH, boxSizing: 'border-box', border: 'none', borderRadius: 0, bgcolor: tokens.ink } }}
        >
          {rail}
        </Drawer>
      </Box>

      <Box component="main" sx={{ flexGrow: 1, minWidth: 0, px: { xs: 2, sm: 3, md: 4 }, py: { xs: 2, sm: 3 } }}>
        {!isDesktop && <Toolbar sx={{ minHeight: 56 }} />}
        <Box sx={{ maxWidth: 1200 }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
