import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useAdminRole } from '@/hooks/useAdminRole';

export function AdminGuard() {
  const { user, loading } = useAuth();
  const { isAdmin, isLoading } = useAdminRole();
  const location = useLocation();

  if (loading || isLoading) {
    return <div className="min-h-screen flex items-center justify-center">Chargement admin...</div>;
  }
  if (!user) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  if (!isAdmin) return <Navigate to="/admin/login" replace />;
  return <Outlet />;
}

