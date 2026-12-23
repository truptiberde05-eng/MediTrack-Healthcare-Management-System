import * as yup from 'yup';
import { nowHHmm, todayISO } from '../utils/format';

/**
 * Yup validation rules for every form. The Spring Boot backend enforces the same rules again,
 * so even if someone bypasses the browser the data is still checked.
 */

export const PHONE_REGEX = /^\+?[0-9]{10,15}$/;
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,}$/;
export const PASSWORD_MESSAGE =
  'Password must be at least 8 characters and include an uppercase letter, a lowercase letter, a number and a special character';

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export const GENDERS = ['MALE', 'FEMALE', 'OTHER'] as const;
export const PATIENT_STATUSES = ['ACTIVE', 'INACTIVE'] as const;
export const DOCTOR_STATUSES = ['ACTIVE', 'INACTIVE', 'ON_LEAVE'] as const;
export const APPOINTMENT_STATUSES = ['SCHEDULED', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'] as const;
export const PAYMENT_STATUSES = ['PAID', 'PENDING', 'PARTIALLY_PAID', 'CANCELLED'] as const;
export const PAYMENT_METHODS = ['CASH', 'CARD', 'UPI', 'INSURANCE', 'BANK_TRANSFER'] as const;
export const ROLES = ['ADMIN', 'DOCTOR', 'RECEPTIONIST'] as const;

const emptyToUndefined = (value: unknown, original: unknown) => (original === '' || original === null ? undefined : value);

// ---------------------------------------------------------------------- auth
export const loginSchema = yup.object({
  email: yup.string().trim().required('Email is required').email('Enter a valid email address'),
  password: yup.string().required('Password is required'),
});
export type LoginFormValues = yup.InferType<typeof loginSchema>;

export const changePasswordSchema = yup.object({
  currentPassword: yup.string().required('Current password is required'),
  newPassword: yup
    .string()
    .required('New password is required')
    .matches(PASSWORD_REGEX, PASSWORD_MESSAGE)
    .notOneOf([yup.ref('currentPassword')], 'The new password must be different from the current password'),
  confirmPassword: yup
    .string()
    .required('Please confirm the new password')
    .oneOf([yup.ref('newPassword')], 'Passwords do not match'),
});
export type ChangePasswordFormValues = yup.InferType<typeof changePasswordSchema>;

// ------------------------------------------------------------------ patients
export const patientSchema = yup.object({
  firstName: yup.string().trim().required('First name is required').max(60, 'First name is too long'),
  lastName: yup.string().trim().required('Last name is required').max(60, 'Last name is too long'),
  dateOfBirth: yup
    .string()
    .required('Date of birth is required')
    .test('valid-date', 'Enter a valid date of birth', (value) => !!value && !Number.isNaN(Date.parse(value)))
    .test('not-future', 'Date of birth must be in the past', (value) => !value || value < todayISO())
    .test('not-too-old', 'Enter a realistic date of birth', (value) => !value || value >= '1900-01-01'),
  gender: yup.string().oneOf(GENDERS, 'Select a gender').required('Gender is required'),
  phone: yup.string().trim().required('Phone is required').matches(PHONE_REGEX, 'Enter a valid phone number (10-15 digits, optional leading +)'),
  email: yup.string().trim().required('Email is required').email('Enter a valid email address'),
  bloodGroup: yup.string().default('').oneOf(['', ...BLOOD_GROUPS], 'Select a valid blood group'),
  address: yup.string().trim().required('Address is required').max(255, 'Address is too long'),
  emergencyContactName: yup.string().trim().required('Emergency contact name is required').max(100, 'Name is too long'),
  emergencyContactPhone: yup
    .string()
    .trim()
    .required('Emergency contact phone is required')
    .matches(PHONE_REGEX, 'Enter a valid phone number (10-15 digits, optional leading +)'),
  status: yup.string().oneOf(PATIENT_STATUSES).required(),
});
export type PatientFormValues = yup.InferType<typeof patientSchema>;

// ------------------------------------------------------------------- doctors
export const doctorSchema = yup.object({
  fullName: yup.string().trim().required('Name is required').max(120, 'Name is too long'),
  email: yup.string().trim().required('Email is required').email('Enter a valid email address'),
  phone: yup.string().trim().required('Phone is required').matches(PHONE_REGEX, 'Enter a valid phone number (10-15 digits, optional leading +)'),
  specialization: yup.string().trim().required('Specialisation is required').max(100),
  qualification: yup.string().trim().required('Qualification is required').max(150),
  experienceYears: yup
    .number()
    .typeError('Enter the years of experience as a number')
    .required('Experience is required')
    .integer('Experience must be a whole number')
    .min(0, 'Experience cannot be negative')
    .max(60, 'Experience cannot be more than 60 years'),
  availability: yup.string().trim().required('Availability is required').max(150),
  status: yup.string().oneOf(DOCTOR_STATUSES).required(),
});
export type DoctorFormValues = yup.InferType<typeof doctorSchema>;

// -------------------------------------------------------------- appointments
export const appointmentSchema = yup.object({
  patientId: yup.number().typeError('Patient is required').required('Patient is required'),
  doctorId: yup.number().typeError('Doctor is required').required('Doctor is required'),
  appointmentDate: yup
    .string()
    .required('Appointment date is required')
    .test('not-past', 'Appointment date cannot be in the past', (value) => !value || value >= todayISO()),
  appointmentTime: yup
    .string()
    .required('Appointment time is required')
    .test('not-past-time', 'Appointment time cannot be in the past', function (value) {
      const date = this.parent.appointmentDate as string | undefined;
      if (!value || !date || date !== todayISO()) return true;
      return value >= nowHHmm();
    }),
  reason: yup.string().trim().required('Reason for visit is required').max(255, 'Reason is too long'),
  notes: yup.string().default('').max(2000, 'Notes are too long'),
});
export type AppointmentFormValues = yup.InferType<typeof appointmentSchema>;

// --------------------------------------------------------------- encounters
const clinicalText = (label: string) => yup.string().default('').max(4000, `${label} is too long`);

export const encounterSchema = yup.object({
  patientId: yup.number().typeError('Patient is required').required('Patient is required'),
  doctorId: yup.number().transform(emptyToUndefined).optional(),
  encounterDate: yup
    .string()
    .required('Encounter date is required')
    .test('not-future', 'Encounter date cannot be in the future', (value) => !value || value <= todayISO()),
  chiefComplaint: yup.string().trim().required('Chief complaint is required').max(255, 'Chief complaint is too long'),
  symptoms: clinicalText('Symptoms'),
  diagnosis: clinicalText('Diagnosis'),
  clinicalNotes: clinicalText('Clinical notes'),
  treatmentPlan: clinicalText('Treatment plan'),
  prescriptionNotes: clinicalText('Prescription notes'),
  followUpDate: yup
    .string()
    .default('')
    .test('after-encounter', 'Follow-up date cannot be before the encounter date', function (value) {
      const encounterDate = this.parent.encounterDate as string | undefined;
      return !value || !encounterDate || value >= encounterDate;
    }),
});
export type EncounterFormValues = yup.InferType<typeof encounterSchema>;

// ------------------------------------------------------------------ billing
const money = (label: string) =>
  yup
    .number()
    .typeError(`${label} must be a number`)
    .required(`${label} is required`)
    .min(0, `${label} cannot be negative`)
    .max(10000000, `${label} is too large`);

export const invoiceSchema = yup.object({
  patientId: yup.number().typeError('Patient is required').required('Patient is required'),
  appointmentId: yup.number().transform(emptyToUndefined).optional(),
  consultationFee: money('Consultation fee'),
  treatmentCharges: money('Treatment charges'),
  additionalCharges: money('Additional charges'),
  invoiceDate: yup.string().required('Invoice date is required'),
  items: yup
    .array()
    .of(
      yup.object({
        description: yup.string().trim().required('Description is required').max(200),
        quantity: yup
          .number()
          .typeError('Quantity must be a number')
          .required('Quantity is required')
          .integer('Quantity must be a whole number')
          .min(1, 'Quantity must be at least 1'),
        unitPrice: money('Unit price'),
      }),
    )
    .default([]),
  paymentStatus: yup.string().oneOf(PAYMENT_STATUSES).required('Payment status is required'),
  paymentMethod: yup
    .string()
    .default('')
    .oneOf(['', ...PAYMENT_METHODS], 'Select a payment method')
    .when('paymentStatus', {
      is: (status: string) => status === 'PAID' || status === 'PARTIALLY_PAID',
      then: (schema) => schema.required('Payment method is required for paid invoices'),
    }),
  amountPaid: yup
    .number()
    .transform(emptyToUndefined)
    .optional()
    .min(0, 'Amount paid cannot be negative')
    .when('paymentStatus', {
      is: 'PARTIALLY_PAID',
      then: (schema) => schema.required('Enter the amount paid so far').moreThan(0, 'Amount paid must be more than 0'),
    }),
});
export type InvoiceFormValues = yup.InferType<typeof invoiceSchema>;

export const paymentStatusSchema = yup.object({
  paymentStatus: yup.string().oneOf(PAYMENT_STATUSES).required('Payment status is required'),
  paymentMethod: yup
    .string()
    .default('')
    .oneOf(['', ...PAYMENT_METHODS], 'Select a payment method')
    .when('paymentStatus', {
      is: (status: string) => status === 'PAID' || status === 'PARTIALLY_PAID',
      then: (schema) => schema.required('Payment method is required'),
    }),
  amountPaid: yup
    .number()
    .transform(emptyToUndefined)
    .optional()
    .min(0, 'Amount paid cannot be negative')
    .when('paymentStatus', {
      is: 'PARTIALLY_PAID',
      then: (schema) => schema.required('Enter the amount paid so far').moreThan(0, 'Amount paid must be more than 0'),
    }),
});
export type PaymentStatusFormValues = yup.InferType<typeof paymentStatusSchema>;

// -------------------------------------------------------------------- users
export const userCreateSchema = yup.object({
  fullName: yup.string().trim().required('Full name is required').max(120),
  email: yup.string().trim().required('Email is required').email('Enter a valid email address'),
  password: yup.string().required('Password is required').matches(PASSWORD_REGEX, PASSWORD_MESSAGE),
  role: yup.string().oneOf(ROLES, 'Select a role').required('Role is required'),
});
export type UserCreateFormValues = yup.InferType<typeof userCreateSchema>;

export const userEditSchema = yup.object({
  fullName: yup.string().trim().required('Full name is required').max(120),
  role: yup.string().oneOf(ROLES, 'Select a role').required('Role is required'),
  enabled: yup.boolean().required(),
});
export type UserEditFormValues = yup.InferType<typeof userEditSchema>;
