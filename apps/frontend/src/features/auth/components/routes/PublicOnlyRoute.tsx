import { Navigate, Outlet } from 'react-router-dom';

import { selectIsAuthenticated, useAuth } from '../../store/auth.store';

export function PublicOnlyRoute() {
  const isAuthenticated = useAuth(selectIsAuthenticated);
  if (isAuthenticated) return <Navigate to="/workspace" replace />;
  return <Outlet />;
}
