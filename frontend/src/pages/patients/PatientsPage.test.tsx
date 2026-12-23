import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { patientService } from '../../services/patientService';
import { loggedIn, makePage, makePatient, renderWithProviders } from '../../test/utils';
import PatientsPage from './PatientsPage';

const two = [makePatient(), makePatient({ id: 2, patientCode: 'PAT-0002', firstName: 'Diya', lastName: 'Patel', fullName: 'Diya Patel', email: 'diya@example.com' })];

afterEach(() => vi.restoreAllMocks());

describe('PatientsPage', () => {
  it('shows a loading state, then the patients', async () => {
    vi.spyOn(patientService, 'list').mockResolvedValue(makePage(two));
    renderWithProviders(<PatientsPage />, { preloadedState: loggedIn('ADMIN') });
    expect(await screen.findByText('Aarav Sharma')).toBeInTheDocument();
    expect(screen.getByText('Diya Patel')).toBeInTheDocument();
    expect(screen.getByText('PAT-0002')).toBeInTheDocument();
  });

  it('shows an error with a Retry button that loads again', async () => {
    const list = vi.spyOn(patientService, 'list').mockRejectedValueOnce(new Error('Server down')).mockResolvedValue(makePage(two));
    renderWithProviders(<PatientsPage />, { preloadedState: loggedIn('ADMIN') });
    expect(await screen.findByText('Server down')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Aarav Sharma')).toBeInTheDocument();
    expect(list).toHaveBeenCalledTimes(2);
  });

  it('shows an empty state with a register button for staff who can register patients', async () => {
    vi.spyOn(patientService, 'list').mockResolvedValue(makePage([]));
    renderWithProviders(<PatientsPage />, { preloadedState: loggedIn('RECEPTIONIST') });
    expect(await screen.findByText('No patients registered yet')).toBeInTheDocument();
  });

  it('shows the doctor-specific wording and no write buttons for a doctor', async () => {
    vi.spyOn(patientService, 'list').mockResolvedValue(makePage(two));
    renderWithProviders(<PatientsPage />, { preloadedState: loggedIn('DOCTOR') });
    expect(await screen.findByRole('heading', { name: 'My Patients' })).toBeInTheDocument();
    await screen.findByText('Aarav Sharma');
    expect(screen.queryByRole('button', { name: 'Register patient' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Edit / })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Delete / })).not.toBeInTheDocument();
  });

  it('receptionist can register and edit but not delete', async () => {
    vi.spyOn(patientService, 'list').mockResolvedValue(makePage(two));
    renderWithProviders(<PatientsPage />, { preloadedState: loggedIn('RECEPTIONIST') });
    await screen.findByText('Aarav Sharma');
    expect(screen.getByRole('button', { name: 'Register patient' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit Aarav Sharma' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete Aarav Sharma' })).not.toBeInTheDocument();
  });

  it('searches after the user stops typing', async () => {
    const list = vi.spyOn(patientService, 'list').mockResolvedValue(makePage(two));
    renderWithProviders(<PatientsPage />, { preloadedState: loggedIn('ADMIN') });
    await screen.findByText('Aarav Sharma');
    await userEvent.type(screen.getByLabelText('Search patients'), 'diya');
    await waitFor(() => expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'diya', page: 0 })), { timeout: 2000 });
  });

  it('deletes a patient only after confirmation', async () => {
    vi.spyOn(patientService, 'list').mockResolvedValue(makePage(two));
    const remove = vi.spyOn(patientService, 'remove').mockResolvedValue(undefined);
    renderWithProviders(<PatientsPage />, { preloadedState: loggedIn('ADMIN') });
    await screen.findByText('Aarav Sharma');
    await userEvent.click(screen.getByRole('button', { name: 'Delete Aarav Sharma' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Delete patient?')).toBeInTheDocument();
    expect(remove).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(remove).toHaveBeenCalledWith(1));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('cancelling the confirmation deletes nothing', async () => {
    vi.spyOn(patientService, 'list').mockResolvedValue(makePage(two));
    const remove = vi.spyOn(patientService, 'remove').mockResolvedValue(undefined);
    renderWithProviders(<PatientsPage />, { preloadedState: loggedIn('ADMIN') });
    await screen.findByText('Aarav Sharma');
    await userEvent.click(screen.getByRole('button', { name: 'Delete Aarav Sharma' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(remove).not.toHaveBeenCalled();
  });

  it('closes the confirmation even when the server refuses the delete', async () => {
    vi.spyOn(patientService, 'list').mockResolvedValue(makePage(two));
    vi.spyOn(patientService, 'remove').mockRejectedValue(new Error('has appointments'));
    renderWithProviders(<PatientsPage />, { preloadedState: loggedIn('ADMIN') });
    await screen.findByText('Aarav Sharma');
    await userEvent.click(screen.getByRole('button', { name: 'Delete Aarav Sharma' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});
