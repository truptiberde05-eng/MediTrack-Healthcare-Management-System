import { Navigate, Outlet, useLocation } from 'react-router-dom';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useAppSelector } from '../store/hooks';
import ForbiddenPage from '../pages/errors/ForbiddenPage';
import { hasPermission, type Permission } from './permissions';

/** Everything inside requires a logged-in user; otherwise go to /login and come back afterwards. */
export function ProtectedRoute() {
  const { user, sessionChecked } = useAppSelector((state) => state.auth);
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  if (!sessionChecked) {
    return <LoadingSpinner fullPage label="Checking your session..." />;
  }
  return <Outlet />;
}

/** Shows the page only when the user's role has the permission, otherwise a "no access" page. */
export function RequirePermission({ permission }: { permission: Permission }) {
  const role = useAppSelector((state) => state.auth.user?.role);
  return hasPermission(role, permission) ? <Outlet /> : <ForbiddenPage />;
}
