import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { todayISO } from '../utils/format';
import { appointmentSchema, changePasswordSchema, doctorSchema, encounterSchema, invoiceSchema, loginSchema, patientSchema, userCreateSchema } from './schemas';

const validPatient = {
  firstName: 'Aarav',
  lastName: 'Sharma',
  dateOfBirth: '1990-04-12',
  gender: 'MALE',
  phone: '9876543210',
  email: 'aarav@example.com',
  bloodGroup: 'A+',
  address: '12 Lake View Road',
  emergencyContactName: 'Neha Sharma',
  emergencyContactPhone: '9876543211',
  status: 'ACTIVE',
};

const errorOf = async (schema: { validate: (v: unknown, o?: object) => Promise<unknown> }, value: unknown, path: string) => {
  try {
    await schema.validate(value, { abortEarly: false });
    return null;
  } catch (e) {
    const err = e as { inner: { path: string; message: string }[] };
    return err.inner.find((i) => i.path === path)?.message ?? null;
  }
};

describe('patientSchema', () => {
  it('accepts a valid patient', async () => {
    await expect(patientSchema.validate(validPatient)).resolves.toBeTruthy();
  });

  it('requires first name, email, phone and address', async () => {
    const empty = { ...validPatient, firstName: '', email: '', phone: '', address: '' };
    expect(await errorOf(patientSchema, empty, 'firstName')).toBe('First name is required');
    expect(await errorOf(patientSchema, empty, 'email')).toBe('Email is required');
    expect(await errorOf(patientSchema, empty, 'phone')).toBe('Phone is required');
    expect(await errorOf(patientSchema, empty, 'address')).toBe('Address is required');
  });

  it('rejects an invalid email', async () => {
    expect(await errorOf(patientSchema, { ...validPatient, email: 'not-an-email' }, 'email')).toBe('Enter a valid email address');
  });

  it.each(['12345', 'abcdefghij', '98765 43210', '+1234567890123456'])('rejects invalid phone "%s"', async (phone) => {
    expect(await errorOf(patientSchema, { ...validPatient, phone }, 'phone')).toMatch(/valid phone number/);
  });

  it.each(['9876543210', '+919876543210'])('accepts phone "%s"', async (phone) => {
    expect(await errorOf(patientSchema, { ...validPatient, phone }, 'phone')).toBeNull();
  });

  it('rejects a date of birth in the future or today', async () => {
    expect(await errorOf(patientSchema, { ...validPatient, dateOfBirth: '2999-01-01' }, 'dateOfBirth')).toBe('Date of birth must be in the past');
    expect(await errorOf(patientSchema, { ...validPatient, dateOfBirth: todayISO() }, 'dateOfBirth')).toBe('Date of birth must be in the past');
  });

  it('rejects an unrealistic date of birth', async () => {
    expect(await errorOf(patientSchema, { ...validPatient, dateOfBirth: '1850-01-01' }, 'dateOfBirth')).toBe('Enter a realistic date of birth');
  });

  it('rejects an unknown blood group but allows blank', async () => {
    expect(await errorOf(patientSchema, { ...validPatient, bloodGroup: 'Z+' }, 'bloodGroup')).toBe('Select a valid blood group');
    expect(await errorOf(patientSchema, { ...validPatient, bloodGroup: '' }, 'bloodGroup')).toBeNull();
  });
});

describe('password rules', () => {
  const pw = (newPassword: string) => ({ currentPassword: 'Old@1234', newPassword, confirmPassword: newPassword });

  it.each(['Sh0rt!', 'alllowercase1!', 'ALLUPPERCASE1!', 'NoDigitsHere!', 'NoSpecial123'])('rejects weak password "%s"', async (value) => {
    expect(await errorOf(changePasswordSchema, pw(value), 'newPassword')).toMatch(/Password must be at least 8 characters/);
  });

  it('accepts a strong password', async () => {
    expect(await errorOf(changePasswordSchema, pw('Str0ng@Pass'), 'newPassword')).toBeNull();
  });

  it('requires the confirmation to match', async () => {
    const value = { currentPassword: 'Old@1234', newPassword: 'Str0ng@Pass', confirmPassword: 'Different@1' };
    expect(await errorOf(changePasswordSchema, value, 'confirmPassword')).toBe('Passwords do not match');
  });

  it('rejects reusing the current password', async () => {
    const value = { currentPassword: 'Str0ng@Pass', newPassword: 'Str0ng@Pass', confirmPassword: 'Str0ng@Pass' };
    expect(await errorOf(changePasswordSchema, value, 'newPassword')).toMatch(/must be different/);
  });

  it('applies the same rule to new users', async () => {
    const value = { fullName: 'A B', email: 'a@b.co', password: 'weak', role: 'DOCTOR' };
    expect(await errorOf(userCreateSchema, value, 'password')).toMatch(/Password must be/);
  });
});

describe('loginSchema', () => {
  it('requires email and password', async () => {
    expect(await errorOf(loginSchema, { email: '', password: '' }, 'email')).toBe('Email is required');
    expect(await errorOf(loginSchema, { email: 'a@b.co', password: '' }, 'password')).toBe('Password is required');
  });
});

describe('appointmentSchema', () => {
  const base = { patientId: 1, doctorId: 2, appointmentDate: '2099-01-01', appointmentTime: '10:00', reason: 'Check-up', notes: '' };

  it('accepts a future appointment', async () => {
    await expect(appointmentSchema.validate(base)).resolves.toBeTruthy();
  });

  it('prevents past dates', async () => {
    expect(await errorOf(appointmentSchema, { ...base, appointmentDate: '2020-01-01' }, 'appointmentDate')).toBe('Appointment date cannot be in the past');
  });

  describe('on today\'s date (clock fixed at 12:00)', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(2026, 11, 22, 12, 0, 0));
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it('rejects a time earlier than now', async () => {
      expect(await errorOf(appointmentSchema, { ...base, appointmentDate: '2026-12-22', appointmentTime: '09:00' }, 'appointmentTime')).toBe(
        'Appointment time cannot be in the past',
      );
    });

    it('accepts a time later than now', async () => {
      expect(await errorOf(appointmentSchema, { ...base, appointmentDate: '2026-12-22', appointmentTime: '15:00' }, 'appointmentTime')).toBeNull();
    });
  });

  it('requires patient, doctor and reason', async () => {
    const value = { ...base, patientId: undefined, doctorId: undefined, reason: '' };
    expect(await errorOf(appointmentSchema, value, 'patientId')).toBe('Patient is required');
    expect(await errorOf(appointmentSchema, value, 'doctorId')).toBe('Doctor is required');
    expect(await errorOf(appointmentSchema, value, 'reason')).toBe('Reason for visit is required');
  });
});

describe('doctorSchema', () => {
  const base = { fullName: 'Dr. A', email: 'a@b.co', phone: '9876543210', specialization: 'Cardiology', qualification: 'MBBS', experienceYears: 5, availability: 'Mon', status: 'ACTIVE' };

  it('rejects negative or huge experience', async () => {
    expect(await errorOf(doctorSchema, { ...base, experienceYears: -1 }, 'experienceYears')).toBe('Experience cannot be negative');
    expect(await errorOf(doctorSchema, { ...base, experienceYears: 61 }, 'experienceYears')).toBe('Experience cannot be more than 60 years');
  });

  it('rejects a non-number', async () => {
    expect(await errorOf(doctorSchema, { ...base, experienceYears: 'abc' }, 'experienceYears')).toBe('Enter the years of experience as a number');
  });
});

describe('encounterSchema', () => {
  const base = { patientId: 1, encounterDate: '2020-01-01', chiefComplaint: 'Fever' };

  it('rejects a future encounter date and a follow-up before the encounter', async () => {
    expect(await errorOf(encounterSchema, { ...base, encounterDate: '2999-01-01' }, 'encounterDate')).toBe('Encounter date cannot be in the future');
    expect(await errorOf(encounterSchema, { ...base, followUpDate: '2019-12-31' }, 'followUpDate')).toBe('Follow-up date cannot be before the encounter date');
  });
});

describe('invoiceSchema', () => {
  const base = {
    patientId: 1,
    consultationFee: 500,
    treatmentCharges: 0,
    additionalCharges: 0,
    invoiceDate: '2026-12-01',
    items: [],
    paymentStatus: 'PENDING',
    paymentMethod: '',
  };

  it('accepts a pending invoice without payment method', async () => {
    await expect(invoiceSchema.validate(base)).resolves.toBeTruthy();
  });

  it('requires a payment method when paid', async () => {
    expect(await errorOf(invoiceSchema, { ...base, paymentStatus: 'PAID' }, 'paymentMethod')).toBe('Payment method is required for paid invoices');
  });

  it('requires an amount for partial payments', async () => {
    expect(await errorOf(invoiceSchema, { ...base, paymentStatus: 'PARTIALLY_PAID', paymentMethod: 'CASH' }, 'amountPaid')).toBe('Enter the amount paid so far');
  });

  it('rejects negative amounts and invalid line items', async () => {
    expect(await errorOf(invoiceSchema, { ...base, consultationFee: -5 }, 'consultationFee')).toBe('Consultation fee cannot be negative');
    const bad = { ...base, items: [{ description: '', quantity: 0, unitPrice: 10 }] };
    expect(await errorOf(invoiceSchema, bad, 'items[0].description')).toBe('Description is required');
    expect(await errorOf(invoiceSchema, bad, 'items[0].quantity')).toBe('Quantity must be at least 1');
  });
});
