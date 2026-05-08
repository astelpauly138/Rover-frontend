import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function ProtectedRoute() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  console.log('[DEBUG] ProtectedRoute: isLoading=', isLoading, 'user=', user?.email ?? null, 'path=', location.pathname);

  if (isLoading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: 'var(--rover-bg)' }}
      >
        <Loader2
          size={20}
          className="animate-spin"
          style={{ color: 'var(--rover-text-tertiary)' }}
        />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  return <Outlet />;
}
