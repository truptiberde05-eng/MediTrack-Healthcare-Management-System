// TypeScript shapes of the data exchanged with the Spring Boot API.
// They mirror the Java DTO records in backend/src/main/java/com/meditrack/dto.

export type Role = 'ADMIN' | 'DOCTOR' | 'RECEPTIONIST';
export type Gender = 'MALE' | 'FEMALE' | 'OTHER';
export type PatientStatus = 'ACTIVE' | 'INACTIVE';
export type DoctorStatus = 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE';
export type AppointmentStatus = 'SCHEDULED' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
export type PaymentStatus = 'PAID' | 'PENDING' | 'PARTIALLY_PAID' | 'CANCELLED';
export type PaymentMethod = 'CASH' | 'CARD' | 'UPI' | 'INSURANCE' | 'BANK_TRANSFER';

export interface PageResponse<T> {
  content: T[];
  page: number; // starts at 0
  size: number;
  totalElements: number;
  totalPages: number;
}

/** Common list parameters. `sort` is "field,asc|desc" (or several of them). */
export interface PageQuery {
  page: number;
  size: number;
  sort?: string | string[];
}

// ------------------------------------------------------------------ auth / users
export interface User {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  enabled: boolean;
  createdAt: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  tokenType: string;
  expiresInSeconds: number;
  user: User;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface UserCreateRequest {
  fullName: string;
  email: string;
  password: string;
  role: Role;
}

export interface UserUpdateRequest {
  fullName: string;
  role: Role;
  enabled: boolean;
}

// ---------------------------------------------------------------------- patients
export interface Patient {
  id: number;
  patientCode: string;
  firstName: string;
  lastName: string;
  fullName: string;
  dateOfBirth: string;
  age: number;
  gender: Gender;
  phone: string;
  email: string;
  bloodGroup: string | null;
  address: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  registrationDate: string;
  status: PatientStatus;
}

export interface PatientRequest {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: Gender;
  phone: string;
  email: string;
  bloodGroup: string | null;
  address: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  status: PatientStatus;
}

export interface PatientQuery extends PageQuery {
  q?: string;
  status?: PatientStatus | '';
  gender?: Gender | '';
}

export interface PatientHistory {
  patient: Patient;
  appointments: Appointment[];
  encounters: Encounter[];
  invoices: Invoice[];
}

// ----------------------------------------------------------------------- doctors
export interface Doctor {
  id: number;
  doctorCode: string;
  fullName: string;
  email: string;
  phone: string;
  specialization: string;
  qualification: string;
  experienceYears: number;
  availability: string;
  status: DoctorStatus;
}

export interface DoctorRequest {
  fullName: string;
  email: string;
  phone: string;
  specialization: string;
  qualification: string;
  experienceYears: number;
  availability: string;
  status: DoctorStatus;
}

export interface DoctorQuery extends PageQuery {
  q?: string;
  status?: DoctorStatus | '';
}

// ------------------------------------------------------------------ appointments
export interface Appointment {
  id: number;
  patientId: number;
  patientCode: string;
  patientName: string;
  doctorId: number;
  doctorName: string;
  specialization: string;
  appointmentDate: string;
  appointmentTime: string; // "HH:mm:ss"
  reason: string;
  notes: string | null;
  status: AppointmentStatus;
}

export interface AppointmentRequest {
  patientId: number;
  doctorId: number;
  appointmentDate: string;
  appointmentTime: string; // "HH:mm"
  reason: string;
  notes: string | null;
}

export interface AppointmentQuery extends PageQuery {
  q?: string;
  doctorId?: number | '';
  patientId?: number | '';
  status?: AppointmentStatus | '';
  date?: string;
  from?: string;
  to?: string;
}

// -------------------------------------------------------------------- encounters
export interface Encounter {
  id: number;
  patientId: number;
  patientCode: string;
  patientName: string;
  doctorId: number;
  doctorName: string;
  encounterDate: string;
  chiefComplaint: string;
  symptoms: string | null;
  diagnosis: string | null;
  clinicalNotes: string | null;
  treatmentPlan: string | null;
  prescriptionNotes: string | null;
  followUpDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EncounterRequest {
  patientId: number;
  doctorId: number | null;
  encounterDate: string;
  chiefComplaint: string;
  symptoms: string | null;
  diagnosis: string | null;
  clinicalNotes: string | null;
  treatmentPlan: string | null;
  prescriptionNotes: string | null;
  followUpDate: string | null;
}

export interface EncounterQuery extends PageQuery {
  q?: string;
  doctorId?: number | '';
  patientId?: number | '';
  from?: string;
  to?: string;
}

// ----------------------------------------------------------------------- billing
export interface InvoiceItem {
  id: number;
  description: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Invoice {
  id: number;
  invoiceNumber: string;
  patientId: number;
  patientCode: string;
  patientName: string;
  appointmentId: number | null;
  consultationFee: number;
  treatmentCharges: number;
  additionalCharges: number;
  itemsTotal: number;
  totalAmount: number;
  amountPaid: number;
  balanceDue: number;
  paymentMethod: PaymentMethod | null;
  paymentStatus: PaymentStatus;
  invoiceDate: string;
  items: InvoiceItem[];
}

export interface InvoiceItemRequest {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface InvoiceRequest {
  patientId: number;
  appointmentId: number | null;
  consultationFee: number;
  treatmentCharges: number;
  additionalCharges: number;
  paymentMethod: PaymentMethod | null;
  paymentStatus: PaymentStatus;
  amountPaid: number | null;
  invoiceDate: string;
  items: InvoiceItemRequest[];
}

export interface PaymentStatusRequest {
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod | null;
  amountPaid: number | null;
}

export interface InvoiceQuery extends PageQuery {
  q?: string;
  patientId?: number | '';
  status?: PaymentStatus | '';
  from?: string;
  to?: string;
}

// --------------------------------------------------------------------- dashboard
export interface DailyCount {
  date: string;
  count: number;
}

export interface DashboardStats {
  role: Role;
  totalPatients: number | null;
  totalDoctors: number | null;
  todaysAppointments: number;
  completedAppointments: number;
  pendingAppointments: number;
  outstandingBillsCount: number | null;
  outstandingBillsAmount: number | null;
  appointmentsByStatus: Record<string, number>;
  appointmentsLast7Days: DailyCount[];
  invoicesByStatus: Record<string, number> | null;
  upcomingAppointments: Appointment[];
}

// ------------------------------------------------------------------------ errors
/** The JSON error body returned by the backend (see ApiError.java). */
export interface ApiErrorBody {
  status: number;
  error: string;
  message: string;
  path: string;
  fieldErrors?: Record<string, string> | null;
}
