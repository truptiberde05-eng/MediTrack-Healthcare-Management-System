import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { patientService } from '../../services/patientService';
import { loggedIn, makePage, makePatient, renderWithProviders } from '../../test/utils';
import PatientFormDialog from './PatientFormDialog';

afterEach(() => vi.restoreAllMocks());

describe('PatientFormDialog', () => {
  it('shows required-field messages and does not submit an empty form', async () => {
    const create = vi.spyOn(patientService, 'create');
    renderWithProviders(<PatientFormDialog open patient={null} onClose={() => {}} />, { preloadedState: loggedIn('RECEPTIONIST') });
    await userEvent.click(screen.getByRole('button', { name: 'Register patient' }));
    expect(await screen.findByText('First name is required')).toBeInTheDocument();
    expect(screen.getByText('Last name is required')).toBeInTheDocument();
    expect(screen.getByText('Phone is required')).toBeInTheDocument();
    expect(screen.getByText('Address is required')).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();
  });

  it('rejects an invalid phone number', async () => {
    renderWithProviders(<PatientFormDialog open patient={null} onClose={() => {}} />, { preloadedState: loggedIn('RECEPTIONIST') });
    await userEvent.type(screen.getByLabelText(/^Phone/), '123');
    await userEvent.click(screen.getByRole('button', { name: 'Register patient' }));
    expect(await screen.findAllByText(/Enter a valid phone number/)).not.toHaveLength(0);
  });

  it('pre-fills the form when editing and sends an update with the patient id', async () => {
    const update = vi.spyOn(patientService, 'update').mockResolvedValue(makePatient());
    vi.spyOn(patientService, 'list').mockResolvedValue(makePage([makePatient()]));
    const onClose = vi.fn();
    renderWithProviders(<PatientFormDialog open patient={makePatient()} onClose={onClose} />, { preloadedState: loggedIn('ADMIN') });
    expect(screen.getByLabelText(/First name/)).toHaveValue('Aarav');
    expect(screen.getByLabelText(/^Email/)).toHaveValue('aarav.sharma@example.com');
    const phone = screen.getByLabelText(/^Phone/);
    await userEvent.clear(phone);
    await userEvent.type(phone, '9111111111');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    expect(update).toHaveBeenCalledWith(1, expect.objectContaining({ phone: '9111111111', firstName: 'Aarav', bloodGroup: 'A+', status: 'ACTIVE' }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it('shows the server error when the save fails', async () => {
    vi.spyOn(patientService, 'update').mockRejectedValue(new Error('A patient with this email already exists'));
    renderWithProviders(<PatientFormDialog open patient={makePatient()} onClose={() => {}} />, { preloadedState: loggedIn('ADMIN') });
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('A patient with this email already exists')).toBeInTheDocument();
  });
});
