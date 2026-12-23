import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { describe, expect, it, vi } from 'vitest';
import { appointmentService } from '../services/appointmentService';
import { authService } from '../services/authService';
import { billingService } from '../services/billingService';
import { dashboardService } from '../services/dashboardService';
import { patientService } from '../services/patientService';
import { setupStore } from '../store';
import { loggedIn, makeAppointment, makePage, makePatient, makeUser } from '../test/utils';
import { tokenStorage } from '../services/apiClient';
import { loginRequest, logoutRequest, sessionExpired } from './auth/authSlice';
import { updateAppointmentStatusRequest } from './appointments/appointmentsSlice';
import { fetchDashboardRequest } from './dashboard/dashboardSlice';
import { deletePatientRequest, fetchPatientsRequest, initialPatientsQuery, savePatientRequest } from './patients/patientsSlice';

const apiError = (status: number, data: object) => {
  const cfg = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;
  return new AxiosError('failed', 'ERR_BAD_REQUEST', cfg, {}, { status, statusText: '', headers: {}, config: cfg, data });
};

const patientRequest = {
  firstName: 'A',
  lastName: 'B',
  dateOfBirth: '1990-01-01',
  gender: 'MALE' as const,
  phone: '9876543210',
  email: 'a@b.co',
  bloodGroup: null,
  address: 'x',
  emergencyContactName: 'y',
  emergencyContactPhone: '9876543211',
  status: 'ACTIVE' as const,
};

describe('auth saga', () => {
  it('stores the token and user after a successful login', async () => {
    vi.spyOn(authService, 'login').mockResolvedValue({ token: 'jwt-123', tokenType: 'Bearer', expiresInSeconds: 60, user: makeUser('DOCTOR') });
    const store = setupStore();
    store.dispatch(loginRequest({ email: 'doctor@example.com', password: 'x' }));
    await vi.waitFor(() => expect(store.getState().auth.user?.role).toBe('DOCTOR'));
    expect(store.getState().auth.token).toBe('jwt-123');
    expect(tokenStorage.get()).toBe('jwt-123');
  });

  it('keeps the user logged out and shows the server message when login fails', async () => {
    vi.spyOn(authService, 'login').mockRejectedValue(apiError(401, { message: 'Invalid email or password' }));
    const store = setupStore();
    store.dispatch(loginRequest({ email: 'a@b.co', password: 'wrong' }));
    await vi.waitFor(() => expect(store.getState().auth.loginStatus).toBe('failed'));
    expect(store.getState().auth.loginError).toBe('Invalid email or password');
    expect(store.getState().auth.user).toBeNull();
    expect(tokenStorage.get()).toBeNull();
  });

  it('logout clears the session even when the server cannot be reached', async () => {
    vi.spyOn(authService, 'logout').mockRejectedValue(new Error('offline'));
    tokenStorage.set('jwt');
    const store = setupStore(loggedIn('ADMIN'));
    store.dispatch(logoutRequest());
    await vi.waitFor(() => expect(store.getState().auth.user).toBeNull());
    expect(tokenStorage.get()).toBeNull();
    expect(store.getState().ui.notification.message).toBe('You have been logged out');
  });

  it('sessionExpired logs the user out with a warning', async () => {
    tokenStorage.set('jwt');
    const store = setupStore(loggedIn('ADMIN'));
    store.dispatch(sessionExpired());
    await vi.waitFor(() => expect(store.getState().auth.user).toBeNull());
    expect(store.getState().ui.notification.severity).toBe('warning');
  });
});

describe('patients saga (list, create, update, delete)', () => {
  it('loads a page of patients into the store', async () => {
    const list = vi.spyOn(patientService, 'list').mockResolvedValue(makePage([makePatient()], { totalElements: 1, totalPages: 1 }));
    const store = setupStore(loggedIn());
    store.dispatch(fetchPatientsRequest({ ...initialPatientsQuery, q: 'aarav' }));
    expect(store.getState().patients.list.loading).toBe(true);
    await vi.waitFor(() => expect(store.getState().patients.list.loaded).toBe(true));
    expect(list).toHaveBeenCalledWith(expect.objectContaining({ q: 'aarav', page: 0 }));
    expect(store.getState().patients.list.items).toHaveLength(1);
    expect(store.getState().patients.list.loading).toBe(false);
  });

  it('stores an error message when loading fails', async () => {
    vi.spyOn(patientService, 'list').mockRejectedValue(apiError(500, { message: 'Something went wrong on the server' }));
    const store = setupStore(loggedIn());
    store.dispatch(fetchPatientsRequest(initialPatientsQuery));
    await vi.waitFor(() => expect(store.getState().patients.list.error).toBe('Something went wrong on the server'));
  });

  it('creating a patient shows a success message and reloads the list', async () => {
    const create = vi.spyOn(patientService, 'create').mockResolvedValue(makePatient({ id: 9 }));
    const list = vi.spyOn(patientService, 'list').mockResolvedValue(makePage([makePatient({ id: 9 })]));
    const store = setupStore(loggedIn());
    store.dispatch(savePatientRequest({ data: patientRequest }));
    await vi.waitFor(() => expect(store.getState().patients.saveStatus).toBe('succeeded'));
    expect(create).toHaveBeenCalledWith(patientRequest);
    expect(store.getState().ui.notification).toMatchObject({ message: 'Patient registered successfully', severity: 'success' });
    await vi.waitFor(() => expect(list).toHaveBeenCalled());
  });

  it('updating a patient calls update with the id', async () => {
    const update = vi.spyOn(patientService, 'update').mockResolvedValue(makePatient());
    vi.spyOn(patientService, 'list').mockResolvedValue(makePage([makePatient()]));
    const store = setupStore(loggedIn());
    store.dispatch(savePatientRequest({ id: 5, data: patientRequest }));
    await vi.waitFor(() => expect(store.getState().patients.saveStatus).toBe('succeeded'));
    expect(update).toHaveBeenCalledWith(5, patientRequest);
    expect(store.getState().ui.notification.message).toBe('Patient updated successfully');
  });

  it('keeps server validation messages when saving fails', async () => {
    vi.spyOn(patientService, 'create').mockRejectedValue(apiError(400, { message: 'Validation failed', fieldErrors: { email: 'Enter a valid email address' } }));
    const store = setupStore(loggedIn());
    store.dispatch(savePatientRequest({ data: patientRequest }));
    await vi.waitFor(() => expect(store.getState().patients.saveStatus).toBe('failed'));
    expect(store.getState().patients.saveError).toBe('Validation failed');
    expect(store.getState().patients.fieldErrors).toEqual({ email: 'Enter a valid email address' });
  });

  it('reports a duplicate-email conflict', async () => {
    vi.spyOn(patientService, 'create').mockRejectedValue(apiError(409, { message: 'A patient with this email already exists' }));
    const store = setupStore(loggedIn());
    store.dispatch(savePatientRequest({ data: patientRequest }));
    await vi.waitFor(() => expect(store.getState().patients.saveError).toBe('A patient with this email already exists'));
  });

  it('deleting shows a message and goes back one page when the last row of a page is removed', async () => {
    const remove = vi.spyOn(patientService, 'remove').mockResolvedValue(undefined);
    const list = vi.spyOn(patientService, 'list').mockResolvedValue(makePage([]));
    const store = setupStore(loggedIn());
    // pretend we are on page 2 (index 1) with a single row
    store.dispatch(fetchPatientsRequest({ ...initialPatientsQuery, page: 1 }));
    list.mockResolvedValueOnce(makePage([makePatient()], { page: 1, totalElements: 11, totalPages: 2 }));
    await vi.waitFor(() => expect(store.getState().patients.list.loaded).toBe(true));
    list.mockClear();
    store.dispatch(deletePatientRequest(1));
    await vi.waitFor(() => expect(store.getState().ui.notification.message).toBe('Patient deleted successfully'));
    expect(remove).toHaveBeenCalledWith(1);
    await vi.waitFor(() => expect(list).toHaveBeenCalledWith(expect.objectContaining({ page: 0 })));
  });

  it('shows the server message when a delete is rejected', async () => {
    vi.spyOn(patientService, 'remove').mockRejectedValue(apiError(409, { message: 'This patient has appointments and cannot be deleted' }));
    const store = setupStore(loggedIn());
    store.dispatch(deletePatientRequest(1));
    await vi.waitFor(() => expect(store.getState().ui.notification.severity).toBe('error'));
    expect(store.getState().ui.notification.message).toBe('This patient has appointments and cannot be deleted');
    expect(store.getState().patients.deleting).toBe(false);
  });
});

describe('appointments saga', () => {
  it('changes the status, notifies and refreshes', async () => {
    const updateStatus = vi.spyOn(appointmentService, 'updateStatus').mockResolvedValue(makeAppointment({ status: 'CONFIRMED' }));
    const list = vi.spyOn(appointmentService, 'list').mockResolvedValue(makePage([makeAppointment()]));
    const store = setupStore(loggedIn('RECEPTIONIST'));
    store.dispatch(updateAppointmentStatusRequest({ id: 4, status: 'CONFIRMED' }));
    await vi.waitFor(() => expect(store.getState().ui.notification.message).toBe('Appointment marked as Confirmed'));
    expect(updateStatus).toHaveBeenCalledWith(4, 'CONFIRMED');
    await vi.waitFor(() => expect(list).toHaveBeenCalled());
    expect(store.getState().appointments.statusUpdatingId).toBeNull();
  });

  it('surfaces a conflict message from the backend', async () => {
    vi.spyOn(appointmentService, 'updateStatus').mockRejectedValue(apiError(400, { message: 'An appointment cannot be changed from COMPLETED to CANCELLED' }));
    const store = setupStore(loggedIn('ADMIN'));
    store.dispatch(updateAppointmentStatusRequest({ id: 4, status: 'CANCELLED' }));
    await vi.waitFor(() => expect(store.getState().ui.notification.severity).toBe('error'));
    expect(store.getState().appointments.statusUpdatingId).toBeNull();
  });
});

describe('billing and dashboard sagas', () => {
  it('stores billing list errors', async () => {
    vi.spyOn(billingService, 'list').mockRejectedValue(apiError(403, { message: 'You do not have permission to perform this action' }));
    const store = setupStore(loggedIn('RECEPTIONIST'));
    const { fetchInvoicesRequest, initialInvoicesQuery } = await import('./billing/billingSlice');
    store.dispatch(fetchInvoicesRequest(initialInvoicesQuery));
    await vi.waitFor(() => expect(store.getState().billing.list.error).toBe('You do not have permission to perform this action'));
  });

  it('loads dashboard statistics', async () => {
    vi.spyOn(dashboardService, 'stats').mockResolvedValue({
      role: 'ADMIN',
      totalPatients: 12,
      totalDoctors: 5,
      todaysAppointments: 6,
      completedAppointments: 2,
      pendingAppointments: 7,
      outstandingBillsCount: 3,
      outstandingBillsAmount: 3000,
      appointmentsByStatus: {},
      appointmentsLast7Days: [],
      invoicesByStatus: {},
      upcomingAppointments: [],
    });
    const store = setupStore(loggedIn());
    store.dispatch(fetchDashboardRequest());
    await vi.waitFor(() => expect(store.getState().dashboard.stats?.totalPatients).toBe(12));
  });
});
