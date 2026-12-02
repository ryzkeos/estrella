import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { use_auth } from '../../context/auth_context';
import { Spinner } from '../ui/feedback';

function Loading() {
  return (
    <div className="page-loading">
      <Spinner />
    </div>
  );
}

export function RequireAuth() {
  const { user, loading } = use_auth();
  const location = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}

export function RequireAdmin() {
  const { user, loading } = use_auth();
  const location = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;
  return <Outlet />;
}

export function GuestOnly() {
  const { user, loading } = use_auth();
  if (loading) return <Loading />;
  if (user) return <Navigate to="/" replace />;
  return <Outlet />;
}
