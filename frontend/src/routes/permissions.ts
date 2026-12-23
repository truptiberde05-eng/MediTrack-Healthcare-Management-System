import type { AppointmentStatus, Role } from '../types';

/**
 * What each role may do in the user interface. This only decides which buttons and pages are shown.
 * The REAL protection is on the backend (Spring Security @PreAuthorize), which rejects forbidden
 * requests with HTTP 403 even if someone calls the API directly.
 */
export type Permission =
  | 'patients.create'
  | 'patients.edit'
  | 'patients.delete'
  | 'doctors.manage'
  | 'appointments.schedule'
  | 'appointments.delete'
  | 'encounters.view'
  | 'encounters.write'
  | 'billing.view'
  | 'billing.manage'
  | 'users.manage';

const MATRIX: Record<Permission, Role[]> = {
  'patients.create': ['ADMIN', 'RECEPTIONIST'],
  'patients.edit': ['ADMIN', 'RECEPTIONIST'],
  'patients.delete': ['ADMIN'],
  'doctors.manage': ['ADMIN'],
  'appointments.schedule': ['ADMIN', 'RECEPTIONIST'],
  'appointments.delete': ['ADMIN'],
  'encounters.view': ['ADMIN', 'DOCTOR'],
  'encounters.write': ['ADMIN', 'DOCTOR'],
  'billing.view': ['ADMIN', 'DOCTOR'],
  'billing.manage': ['ADMIN'],
  'users.manage': ['ADMIN'],
};

export function hasPermission(role: Role | null | undefined, permission: Permission): boolean {
  return !!role && MATRIX[permission].includes(role);
}

/** Where a user lands after logging in. The dashboard itself shows role-specific content. */
export function homeFor(_role: Role | null | undefined): string {
  return '/dashboard';
}

/** Mirrors AppointmentService.isTransitionAllowed + roleMaySet on the backend. */
export function allowedStatusTargets(role: Role | null | undefined, current: AppointmentStatus): AppointmentStatus[] {
  if (!role) return [];
  let byFlow: AppointmentStatus[];
  switch (current) {
    case 'SCHEDULED':
      byFlow = ['CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'];
      break;
    case 'CONFIRMED':
      byFlow = ['COMPLETED', 'CANCELLED', 'NO_SHOW'];
      break;
    default:
      byFlow = [];
  }
  const byRole: Record<Role, AppointmentStatus[]> = {
    ADMIN: ['CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'],
    RECEPTIONIST: ['CONFIRMED', 'CANCELLED'],
    DOCTOR: ['CONFIRMED', 'COMPLETED', 'NO_SHOW'],
  };
  return byFlow.filter((status) => byRole[role].includes(status));
}
