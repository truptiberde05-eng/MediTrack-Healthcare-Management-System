import { ThemeProvider } from '@mui/material';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { buildInitialAuthState } from '../features/auth/authSlice';
import { setupStore, type RootState } from '../store';
import theme from '../theme';
import type { Appointment, Doctor, PageResponse, Patient, Role, User } from '../types';

export function makeUser(role: Role = 'ADMIN', overrides: Partial<User> = {}): User {
  return { id: 1, fullName: `Test ${role}`, email: `${role.toLowerCase()}@example.com`, role, enabled: true, createdAt: '2026-01-01T10:00:00', ...overrides };
}

/** A Redux "auth" slice that represents a logged-in user (no network call needed). */
export function loggedIn(role: Role = 'ADMIN'): Partial<RootState> {
  return { auth: { ...buildInitialAuthState(), user: makeUser(role), token: 'test-token', sessionChecked: true } };
}

export function makePatient(overrides: Partial<Patient> = {}): Patient {
  return {
    id: 1,
    patientCode: 'PAT-0001',
    firstName: 'Aarav',
    lastName: 'Sharma',
    fullName: 'Aarav Sharma',
    dateOfBirth: '1990-04-12',
    age: 36,
    gender: 'MALE',
    phone: '9000000001',
    email: 'aarav.sharma@example.com',
    bloodGroup: 'A+',
    address: '12 Lake View Road, Pune',
    emergencyContactName: 'Neha Sharma',
    emergencyContactPhone: '9000000201',
    registrationDate: '2026-08-22',
    status: 'ACTIVE',
    ...overrides,
  };
}

export function makeDoctor(overrides: Partial<Doctor> = {}): Doctor {
  return {
    id: 1,
    doctorCode: 'DOC-0001',
    fullName: 'Dr. Priya Nair',
    email: 'doctor@meditrack.com',
    phone: '9000000101',
    specialization: 'General Medicine',
    qualification: 'MBBS, MD',
    experienceYears: 12,
    availability: 'Mon-Fri 09:00-17:00',
    status: 'ACTIVE',
    ...overrides,
  };
}

export function makeAppointment(overrides: Partial<Appointment> = {}): Appointment {
  return {
    id: 1,
    patientId: 1,
    patientCode: 'PAT-0001',
    patientName: 'Aarav Sharma',
    doctorId: 1,
    doctorName: 'Dr. Priya Nair',
    specialization: 'General Medicine',
    appointmentDate: '2099-01-01',
    appointmentTime: '09:30:00',
    reason: 'Follow-up visit',
    notes: null,
    status: 'SCHEDULED',
    ...overrides,
  };
}

export function makePage<T>(content: T[], overrides: Partial<PageResponse<T>> = {}): PageResponse<T> {
  return { content, page: 0, size: 10, totalElements: content.length, totalPages: content.length ? 1 : 0, ...overrides };
}

interface Options {
  route?: string;
  preloadedState?: Partial<RootState>;
  store?: ReturnType<typeof setupStore>;
}

export function renderWithProviders(ui: ReactElement, { route = '/', preloadedState, store = setupStore(preloadedState) }: Options = {}) {
  return {
    store,
    ...render(
      <Provider store={store}>
        <ThemeProvider theme={theme}>
          <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
        </ThemeProvider>
      </Provider>,
    ),
  };
}
