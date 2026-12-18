import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { PageLoader } from '../components/ui';
import { useAuth } from '../context/AuthContext';

export function CustomerRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  return <Outlet />;
}

export function AdminRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/admin/login" replace state={{ from: location }} />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;
  return <Outlet />;
}

/** Pages for signed-out visitors; once signed in, users continue to where they were headed. */
export function GuestRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (user) {
    const from = location.state?.from;
    const fallback = user.role === 'admin' ? '/admin' : '/account';
    const target = from ? `${from.pathname}${from.search || ''}` : fallback;
    const allowed = user.role === 'admin' ? target.startsWith('/admin') : !target.startsWith('/admin');
    return <Navigate to={allowed ? target : fallback} replace />;
  }
  return <Outlet />;
}
