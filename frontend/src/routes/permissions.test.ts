import { describe, expect, it } from 'vitest';
import { navItemsFor } from '../components/layout/navItems';
import { allowedStatusTargets, hasPermission } from './permissions';

describe('hasPermission (mirrors the backend @PreAuthorize rules)', () => {
  it('admin can do everything', () => {
    (['patients.create', 'patients.delete', 'doctors.manage', 'billing.manage', 'users.manage', 'encounters.write'] as const).forEach((p) =>
      expect(hasPermission('ADMIN', p)).toBe(true),
    );
  });

  it('receptionist registers patients and schedules appointments, nothing clinical or financial', () => {
    expect(hasPermission('RECEPTIONIST', 'patients.create')).toBe(true);
    expect(hasPermission('RECEPTIONIST', 'patients.edit')).toBe(true);
    expect(hasPermission('RECEPTIONIST', 'appointments.schedule')).toBe(true);
    expect(hasPermission('RECEPTIONIST', 'patients.delete')).toBe(false);
    expect(hasPermission('RECEPTIONIST', 'encounters.view')).toBe(false);
    expect(hasPermission('RECEPTIONIST', 'billing.view')).toBe(false);
    expect(hasPermission('RECEPTIONIST', 'users.manage')).toBe(false);
  });

  it('doctor writes encounters and views billing but cannot manage patients, doctors or invoices', () => {
    expect(hasPermission('DOCTOR', 'encounters.write')).toBe(true);
    expect(hasPermission('DOCTOR', 'billing.view')).toBe(true);
    expect(hasPermission('DOCTOR', 'billing.manage')).toBe(false);
    expect(hasPermission('DOCTOR', 'patients.create')).toBe(false);
    expect(hasPermission('DOCTOR', 'doctors.manage')).toBe(false);
    expect(hasPermission('DOCTOR', 'appointments.schedule')).toBe(false);
  });

  it('nobody without a role has any permission', () => {
    expect(hasPermission(null, 'patients.create')).toBe(false);
    expect(hasPermission(undefined, 'billing.view')).toBe(false);
  });
});

describe('allowedStatusTargets', () => {
  it('receptionist can only confirm or cancel', () => {
    expect(allowedStatusTargets('RECEPTIONIST', 'SCHEDULED')).toEqual(['CONFIRMED', 'CANCELLED']);
    expect(allowedStatusTargets('RECEPTIONIST', 'CONFIRMED')).toEqual(['CANCELLED']);
  });

  it('doctor can confirm, complete or mark no-show but not cancel', () => {
    expect(allowedStatusTargets('DOCTOR', 'SCHEDULED')).toEqual(['CONFIRMED', 'COMPLETED', 'NO_SHOW']);
    expect(allowedStatusTargets('DOCTOR', 'CONFIRMED')).toEqual(['COMPLETED', 'NO_SHOW']);
  });

  it('admin has every forward step', () => {
    expect(allowedStatusTargets('ADMIN', 'SCHEDULED')).toEqual(['CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW']);
  });

  it('finished appointments cannot change', () => {
    (['COMPLETED', 'CANCELLED', 'NO_SHOW'] as const).forEach((s) => expect(allowedStatusTargets('ADMIN', s)).toEqual([]));
  });
});

describe('navItemsFor (role-based navigation)', () => {
  const labels = (role: Parameters<typeof navItemsFor>[0]) => navItemsFor(role).map((i) => i.label);

  it('admin sees every section', () => {
    expect(labels('ADMIN')).toEqual(['Dashboard', 'Patients', 'Doctors', 'Appointments', 'Encounters', 'Billing', 'Users', 'My Profile']);
  });

  it('doctor sees own patients/appointments, encounters and billing but not doctors or users', () => {
    expect(labels('DOCTOR')).toEqual(['Dashboard', 'My Patients', 'My Appointments', 'Encounters', 'Billing', 'My Profile']);
  });

  it('receptionist sees no encounters, billing, doctors or users', () => {
    expect(labels('RECEPTIONIST')).toEqual(['Dashboard', 'Patients', 'Appointments', 'My Profile']);
  });
});
