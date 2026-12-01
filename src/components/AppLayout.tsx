import { useState, type ReactNode } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Box,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import GridViewIcon from '@mui/icons-material/GridView';
import InventoryIcon from '@mui/icons-material/Inventory2';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import DashboardIcon from '@mui/icons-material/Dashboard';
import GroupIcon from '@mui/icons-material/Group';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonIcon from '@mui/icons-material/Person';
import type { Role } from '../api/types';
import { ADMIN_ROLES, DASHBOARD_ROLES, useAuth } from '../auth/AuthContext';

const DRAWER_WIDTH = 220;

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  roles?: Role[]; // undefined = every authenticated user
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Warehouse map', icon: <GridViewIcon /> },
  { to: '/pallets', label: 'Pallets & movements', icon: <InventoryIcon /> },
  { to: '/shuttle', label: 'Shuttle', icon: <LocalShippingIcon /> },
  { to: '/dashboard', label: 'Dashboard', icon: <DashboardIcon />, roles: DASHBOARD_ROLES },
  { to: '/users', label: 'Users', icon: <GroupIcon />, roles: ADMIN_ROLES },
];

/** AppBar + navigation drawer: temporary (hamburger) on mobile, permanent from `md` up. */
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

  const drawerContent = (
    <Box component="nav" aria-label="Main navigation">
      <Toolbar />
      <List>
        {visibleItems.map((item) => (
          <ListItemButton
            key={item.to}
            component={NavLink}
            to={item.to}
            end={item.to === '/'}
            data-testid={`nav-${item.to === '/' ? 'map' : item.to.slice(1)}`}
            onClick={() => setMobileOpen(false)}
            sx={{ '&.active': { bgcolor: 'action.selected', fontWeight: 600 } }}
          >
            <ListItemIcon sx={{ minWidth: 40 }}>{item.icon}</ListItemIcon>
            <ListItemText primary={item.label} />
          </ListItemButton>
        ))}
      </List>
      <Divider />
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar position="fixed" sx={{ zIndex: (t) => t.zIndex.drawer + 1 }}>
        <Toolbar sx={{ gap: 1 }}>
          {!isDesktop && (
            <IconButton
              color="inherit"
              edge="start"
              aria-label="Open navigation"
              data-testid="nav-toggle"
              onClick={() => setMobileOpen(true)}
            >
              <MenuIcon />
            </IconButton>
          )}
          <Typography variant="h6" component="div" noWrap sx={{ flexGrow: 1, minWidth: 0, visibility: { xs: 'hidden', sm: 'visible' } }}>
            WMS
          </Typography>
          {user && (
            <Chip
              data-testid="current-user"
              icon={<PersonIcon />}
              label={`${user.username} · ${user.role}`}
              size="small"
              sx={{
                bgcolor: 'rgba(255,255,255,0.15)',
                color: 'inherit',
                maxWidth: { xs: '62vw', sm: 'none' },
                '& .MuiChip-icon': { color: 'inherit' },
              }}
            />
          )}
          <Tooltip title="Log out">
            <IconButton color="inherit" aria-label="Log out" data-testid="logout" onClick={handleLogout}>
              <LogoutIcon />
            </IconButton>
          </Tooltip>
        </Toolbar>
      </AppBar>

      <Box component="aside" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        <Drawer
          variant={isDesktop ? 'permanent' : 'temporary'}
          open={isDesktop || mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{ '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box' } }}
        >
          {drawerContent}
        </Drawer>
      </Box>

      <Box component="main" sx={{ flexGrow: 1, minWidth: 0, p: { xs: 2, sm: 3 } }}>
        <Toolbar />
        <Outlet />
      </Box>
    </Box>
  );
}
