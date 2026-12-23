import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { authService } from '../../services/authService';
import { setupStore } from '../../store';
import { loggedIn, makeUser, renderWithProviders } from '../../test/utils';
import LoginPage from './LoginPage';

const ui = (
  <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/dashboard" element={<div>Dashboard home</div>} />
    <Route path="/patients" element={<div>Patients list</div>} />
  </Routes>
);

describe('LoginPage', () => {
  it('shows validation messages and does not call the API for an empty form', async () => {
    const login = vi.spyOn(authService, 'login');
    renderWithProviders(ui, { route: '/login' });
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('rejects a badly formatted email', async () => {
    renderWithProviders(ui, { route: '/login' });
    await userEvent.type(screen.getByLabelText(/email/i), 'not-an-email');
    await userEvent.type(screen.getByLabelText('Password', { selector: 'input' }), 'x');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
  });

  it('logs in and moves to the dashboard', async () => {
    const login = vi.spyOn(authService, 'login').mockResolvedValue({ token: 't', tokenType: 'Bearer', expiresInSeconds: 60, user: makeUser('ADMIN') });
    renderWithProviders(ui, { route: '/login' });
    await userEvent.type(screen.getByLabelText(/email/i), '  admin@example.com ');
    await userEvent.type(screen.getByLabelText('Password', { selector: 'input' }), 'any-password');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Dashboard home')).toBeInTheDocument();
    expect(login).toHaveBeenCalledWith({ email: 'admin@example.com', password: 'any-password' });
  });

  it('shows the server error when the credentials are wrong', async () => {
    const store = setupStore();
    renderWithProviders(ui, { route: '/login', store });
    store.dispatch({ type: 'auth/loginFailure', payload: 'Invalid email or password' });
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });

  it('toggles password visibility', async () => {
    renderWithProviders(ui, { route: '/login' });
    const password = screen.getByLabelText('Password', { selector: 'input' });
    expect(password).toHaveAttribute('type', 'password');
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password).toHaveAttribute('type', 'text');
  });

  it('fills the email when a demo chip is clicked (no password is ever filled in)', async () => {
    renderWithProviders(ui, { route: '/login' });
    await userEvent.click(screen.getByText('Doctor'));
    await waitFor(() => expect(screen.getByLabelText(/email/i)).toHaveValue('doctor@meditrack.com'));
    expect(screen.getByLabelText('Password', { selector: 'input' })).toHaveValue('');
  });

  it('sends an already logged-in user straight to the dashboard', () => {
    renderWithProviders(ui, { route: '/login', preloadedState: loggedIn('DOCTOR') });
    expect(screen.getByText('Dashboard home')).toBeInTheDocument();
  });
});
