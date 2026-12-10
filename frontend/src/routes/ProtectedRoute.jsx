import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function ProtectedRoute() {
  const { user, ready } = useAuth();
  if (!ready) return <LoadingSpinner label="Checking session" />;
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}
