import { Navigate, Outlet } from 'react-router-dom';

import { useSessionGuard } from '../../hooks/use-session-guard';
import { selectIsAuthenticated, useAuth } from '../../store/auth.store';

export function ProtectedRoute() {
  const isAuthenticated = useAuth(selectIsAuthenticated);
  useSessionGuard();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Outlet />;
}
