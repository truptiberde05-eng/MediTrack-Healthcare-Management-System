import AssignmentIcon from '@mui/icons-material/AssignmentOutlined';
import DashboardIcon from '@mui/icons-material/DashboardOutlined';
import EventNoteIcon from '@mui/icons-material/EventNoteOutlined';
import ManageAccountsIcon from '@mui/icons-material/ManageAccountsOutlined';
import MedicalServicesIcon from '@mui/icons-material/MedicalServicesOutlined';
import PeopleIcon from '@mui/icons-material/PeopleAltOutlined';
import PersonIcon from '@mui/icons-material/PersonOutline';
import ReceiptIcon from '@mui/icons-material/ReceiptLongOutlined';
import type { ReactNode } from 'react';
import { hasPermission } from '../../routes/permissions';
import type { Role } from '../../types';

export interface NavItem {
  label: string;
  path: string;
  icon: ReactNode;
}

/** The sidebar entries a given role can see. */
export function navItemsFor(role: Role | null | undefined): NavItem[] {
  const items: NavItem[] = [{ label: 'Dashboard', path: '/dashboard', icon: <DashboardIcon /> }];
  items.push({ label: role === 'DOCTOR' ? 'My Patients' : 'Patients', path: '/patients', icon: <PeopleIcon /> });
  if (hasPermission(role, 'doctors.manage')) {
    items.push({ label: 'Doctors', path: '/doctors', icon: <MedicalServicesIcon /> });
  }
  items.push({ label: role === 'DOCTOR' ? 'My Appointments' : 'Appointments', path: '/appointments', icon: <EventNoteIcon /> });
  if (hasPermission(role, 'encounters.view')) {
    items.push({ label: 'Encounters', path: '/encounters', icon: <AssignmentIcon /> });
  }
  if (hasPermission(role, 'billing.view')) {
    items.push({ label: 'Billing', path: '/billing', icon: <ReceiptIcon /> });
  }
  if (hasPermission(role, 'users.manage')) {
    items.push({ label: 'Users', path: '/users', icon: <ManageAccountsIcon /> });
  }
  items.push({ label: 'My Profile', path: '/profile', icon: <PersonIcon /> });
  return items;
}
