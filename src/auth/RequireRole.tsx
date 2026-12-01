import type { ReactNode } from 'react';
import type { Role } from '../api/types';
import { NotAuthorized } from '../pages/NotAuthorized';
import { useAuth } from './AuthContext';

/** Renders children only for the given roles. The API enforces the same rule; this is UX only. */
export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { hasRole } = useAuth();
  return hasRole(...roles) ? <>{children}</> : <NotAuthorized />;
}
