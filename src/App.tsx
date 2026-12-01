import { Navigate, Route, Routes } from 'react-router-dom';
import { ADMIN_ROLES, DASHBOARD_ROLES } from './auth/AuthContext';
import { RequireAuth } from './auth/RequireAuth';
import { RequireRole } from './auth/RequireRole';
import { AppLayout } from './components/AppLayout';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { MapPage } from './pages/MapPage';
import { PalletsPage } from './pages/PalletsPage';
import { ShuttlePage } from './pages/ShuttlePage';
import { UsersPage } from './pages/UsersPage';

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route index element={<MapPage />} />
        <Route path="pallets" element={<PalletsPage />} />
        <Route path="shuttle" element={<ShuttlePage />} />
        <Route
          path="dashboard"
          element={
            <RequireRole roles={DASHBOARD_ROLES}>
              <DashboardPage />
            </RequireRole>
          }
        />
        <Route
          path="users"
          element={
            <RequireRole roles={ADMIN_ROLES}>
              <UsersPage />
            </RequireRole>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
