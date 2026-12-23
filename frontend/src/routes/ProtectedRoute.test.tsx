import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { buildInitialAuthState } from '../features/auth/authSlice';
import { loggedIn, makeUser, renderWithProviders } from '../test/utils';
import { ProtectedRoute, RequirePermission } from './ProtectedRoute';

const ui = (
  <Routes>
    <Route path="/login" element={<div>Login screen</div>} />
    <Route element={<ProtectedRoute />}>
      <Route path="/dashboard" element={<div>Dashboard</div>} />
      <Route element={<RequirePermission permission="billing.view" />}>
        <Route path="/billing" element={<div>Billing secrets</div>} />
      </Route>
      <Route element={<RequirePermission permission="users.manage" />}>
        <Route path="/users" element={<div>User admin</div>} />
      </Route>
    </Route>
  </Routes>
);

describe('route guards', () => {
  it('redirects a visitor without a session to the login page', () => {
    renderWithProviders(ui, { route: '/dashboard' });
    expect(screen.getByText('Login screen')).toBeInTheDocument();
    expect(screen.queryByText('Dashboard')).not.toBeInTheDocument();
  });

  it('waits while a stored session is being verified', () => {
    renderWithProviders(ui, { route: '/dashboard', preloadedState: { auth: { ...buildInitialAuthState(), user: makeUser('ADMIN'), token: 't', sessionChecked: false } } });
    expect(screen.getByText('Checking your session...')).toBeInTheDocument();
    expect(screen.queryByText('Dashboard')).not.toBeInTheDocument();
  });

  it('lets a logged-in user in', () => {
    renderWithProviders(ui, { route: '/dashboard', preloadedState: loggedIn('RECEPTIONIST') });
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('shows the "no access" page when a receptionist opens billing', () => {
    renderWithProviders(ui, { route: '/billing', preloadedState: loggedIn('RECEPTIONIST') });
    expect(screen.getByText('You do not have access to this page')).toBeInTheDocument();
    expect(screen.queryByText('Billing secrets')).not.toBeInTheDocument();
  });

  it('lets a doctor view billing but not manage users', () => {
    const { unmount } = renderWithProviders(ui, { route: '/billing', preloadedState: loggedIn('DOCTOR') });
    expect(screen.getByText('Billing secrets')).toBeInTheDocument();
    unmount();
    renderWithProviders(ui, { route: '/users', preloadedState: loggedIn('DOCTOR') });
    expect(screen.getByText('You do not have access to this page')).toBeInTheDocument();
  });

  it('lets an admin open user management', () => {
    renderWithProviders(ui, { route: '/users', preloadedState: loggedIn('ADMIN') });
    expect(screen.getByText('User admin')).toBeInTheDocument();
  });
});
