import { Suspense, lazy, useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import LoadingSpinner from './components/common/LoadingSpinner';
import SuccessSnackbar from './components/common/SuccessSnackbar';
import AppLayout from './components/layout/AppLayout';
import { restoreSessionRequest } from './features/auth/authSlice';
import LoginPage from './pages/auth/LoginPage';
import NotFoundPage from './pages/errors/NotFoundPage';
import { ProtectedRoute, RequirePermission } from './routes/ProtectedRoute';
import { useAppDispatch, useAppSelector } from './store/hooks';

const AppointmentsPage = lazy(() => import('./pages/appointments/AppointmentsPage'));
const BillingPage = lazy(() => import('./pages/billing/BillingPage'));
const DashboardPage = lazy(() => import('./pages/dashboard/DashboardPage'));
const DoctorsPage = lazy(() => import('./pages/doctors/DoctorsPage'));
const EncounterDetailPage = lazy(() => import('./pages/encounters/EncounterDetailPage'));
const EncounterFormPage = lazy(() => import('./pages/encounters/EncounterFormPage'));
const EncountersPage = lazy(() => import('./pages/encounters/EncountersPage'));
const PatientDetailPage = lazy(() => import('./pages/patients/PatientDetailPage'));
const PatientsPage = lazy(() => import('./pages/patients/PatientsPage'));
const ProfilePage = lazy(() => import('./pages/profile/ProfilePage'));
const UsersPage = lazy(() => import('./pages/users/UsersPage'));

export default function App() {
  const dispatch = useAppDispatch();
  const token = useAppSelector((state) => state.auth.token);

  // On page load, ask the backend whether the saved token is still valid.
  useEffect(() => {
    if (token) dispatch(restoreSessionRequest());
    // Only on first load: a fresh login already proves the token is valid.
  }, []);

  return (
    <>
      <Suspense fallback={<LoadingSpinner fullPage />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/patients" element={<PatientsPage />} />
            <Route path="/patients/:id" element={<PatientDetailPage />} />
            <Route path="/appointments" element={<AppointmentsPage />} />
            <Route path="/profile" element={<ProfilePage />} />

            <Route element={<RequirePermission permission="doctors.manage" />}>
              <Route path="/doctors" element={<DoctorsPage />} />
            </Route>
            <Route element={<RequirePermission permission="encounters.view" />}>
              <Route path="/encounters" element={<EncountersPage />} />
              <Route path="/encounters/new" element={<EncounterFormPage />} />
              <Route path="/encounters/:id" element={<EncounterDetailPage />} />
              <Route path="/encounters/:id/edit" element={<EncounterFormPage />} />
            </Route>
            <Route element={<RequirePermission permission="billing.view" />}>
              <Route path="/billing" element={<BillingPage />} />
            </Route>
            <Route element={<RequirePermission permission="users.manage" />}>
              <Route path="/users" element={<UsersPage />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
      </Suspense>
      <SuccessSnackbar />
    </>
  );
}
