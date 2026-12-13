import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import RoleProtectedRoute from './RoleProtectedRoute';
import UnauthorizedPage from '../pages/UnauthorizedPage';
import LoginPage from '../pages/LoginPage';
import SignupPage from '../pages/SignupPage';
import DashboardPage from '../pages/DashboardPage';
import ContractListPage from '../pages/ContractListPage';
import ContractFormPage from '../pages/ContractFormPage';
import ContractDetailPage from '../pages/ContractDetailPage';
import AppShell from '../components/layout/AppShell';
import { useAuth } from '../context/AuthContext';

function GuestOnly({ children }) {
  const { user, ready } = useAuth();
  if (!ready) return null;
  if (user) return <Navigate to="/" replace />;
  return children;
}

function ShellLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
      <Route path="/signup" element={<GuestOnly><SignupPage /></GuestOnly>} />
      <Route element={<ProtectedRoute />}>
        <Route path="unauthorized" element={<UnauthorizedPage />} />
        <Route element={<RoleProtectedRoute roles={['ADMIN', 'USER']} />}>
        <Route element={<ShellLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="contracts" element={<ContractListPage />} />
          <Route path="contracts/new" element={<ContractFormPage />} />
          <Route path="contracts/:id" element={<ContractDetailPage />} />
          <Route path="contracts/:id/edit" element={<ContractFormPage />} />
        </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
