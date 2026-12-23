import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditCalendarIcon from '@mui/icons-material/EditCalendarOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import { Box, Button, CircularProgress, IconButton, Menu, MenuItem, TextField, Tooltip, Typography } from '@mui/material';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import DataTable, { type Column } from '../../components/common/DataTable';
import { DoctorAutocomplete } from '../../components/common/EntityAutocomplete';
import PageHeader from '../../components/common/PageHeader';
import SearchField from '../../components/common/SearchField';
import StatusChip from '../../components/common/StatusChip';
import {
  deleteAppointmentRequest,
  fetchAppointmentsRequest,
  resetAppointmentSave,
  updateAppointmentStatusRequest,
} from '../../features/appointments/appointmentsSlice';
import { allowedStatusTargets, hasPermission } from '../../routes/permissions';
import { doctorService } from '../../services/doctorService';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import type { Appointment, AppointmentQuery, AppointmentStatus } from '../../types';
import { formatDate, formatTime, humanize } from '../../utils/format';
import { APPOINTMENT_STATUSES } from '../../validation/schemas';
import AppointmentFormDialog from './AppointmentFormDialog';

const STATUS_ACTION_LABEL: Record<AppointmentStatus, string> = {
  SCHEDULED: 'Scheduled',
  CONFIRMED: 'Confirm appointment',
  COMPLETED: 'Mark as completed',
  CANCELLED: 'Cancel appointment',
  NO_SHOW: 'Mark as no-show',
};

export default function AppointmentsPage() {
  const dispatch = useAppDispatch();
  const [searchParams] = useSearchParams();
  const role = useAppSelector((state) => state.auth.user?.role);
  const { list, query, deleting, statusUpdatingId } = useAppSelector((state) => state.appointments);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Appointment | null>(null);
  const [toDelete, setToDelete] = useState<Appointment | null>(null);
  const [toCancel, setToCancel] = useState<Appointment | null>(null);
  const [menu, setMenu] = useState<{ anchor: HTMLElement; appointment: Appointment } | null>(null);
  const [doctorOption, setDoctorOption] = useState<{ id: number; label: string } | null>(null);

  const isDoctor = role === 'DOCTOR';
  const canSchedule = hasPermission(role, 'appointments.schedule');
  const canDelete = hasPermission(role, 'appointments.delete');

  const load = useCallback((changes: Partial<AppointmentQuery> = {}) => dispatch(fetchAppointmentsRequest({ ...query, ...changes })), [dispatch, query]);

  // On first load: honour ?doctorId= / ?patientId= from links on other pages (for example "View appointments").
  useEffect(() => {
    const doctorParam = Number(searchParams.get('doctorId'));
    const patientParam = Number(searchParams.get('patientId'));
    const next: AppointmentQuery = { ...query, page: 0 };
    if (doctorParam > 0 && !isDoctor) {
      next.doctorId = doctorParam;
      doctorService
        .get(doctorParam)
        .then((d) => setDoctorOption({ id: d.id, label: `${d.fullName} - ${d.specialization}` }))
        .catch(() => undefined);
    }
    if (patientParam > 0) next.patientId = patientParam;
    dispatch(fetchAppointmentsRequest(next));
  }, []);

  const closeForm = useCallback(() => setFormOpen(false), []);
  const openForm = (appointment: Appointment | null) => {
    dispatch(resetAppointmentSave());
    setEditing(appointment);
    setFormOpen(true);
  };

  const wasDeleting = useRef(false);
  useEffect(() => {
    if (wasDeleting.current && !deleting) setToDelete(null);
    wasDeleting.current = deleting;
  }, [deleting]);

  const changeStatus = (appointment: Appointment, status: AppointmentStatus) => {
    setMenu(null);
    if (status === 'CANCELLED') {
      setToCancel(appointment);
    } else {
      dispatch(updateAppointmentStatusRequest({ id: appointment.id, status }));
    }
  };

  const columns: Column<Appointment>[] = [
    {
      id: 'when',
      label: 'Date & time',
      sortField: 'appointmentDate',
      render: (a) => (
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{formatDate(a.appointmentDate)}</Typography>
          <Typography variant="caption" color="text.secondary">{formatTime(a.appointmentTime)}</Typography>
        </Box>
      ),
    },
    {
      id: 'patient',
      label: 'Patient',
      render: (a) => (
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{a.patientName}</Typography>
          <Typography variant="caption" color="text.secondary">{a.patientCode}</Typography>
        </Box>
      ),
    },
    {
      id: 'doctor',
      label: 'Doctor',
      hideOnMobile: true,
      render: (a) => (
        <Box>
          <Typography variant="body2">{a.doctorName}</Typography>
          <Typography variant="caption" color="text.secondary">{a.specialization}</Typography>
        </Box>
      ),
    },
    { id: 'reason', label: 'Reason', hideOnMobile: true, render: (a) => a.reason },
    { id: 'status', label: 'Status', sortField: 'status', render: (a) => <StatusChip status={a.status} /> },
    {
      id: 'actions',
      label: 'Actions',
      align: 'right',
      render: (a) => {
        const targets = allowedStatusTargets(role, a.status);
        const editable = canSchedule && (a.status === 'SCHEDULED' || a.status === 'CONFIRMED');
        return (
          <Box sx={{ whiteSpace: 'nowrap' }}>
            {editable && (
              <Tooltip title="Reschedule / edit">
                <IconButton aria-label={`Reschedule appointment of ${a.patientName}`} size="small" onClick={() => openForm(a)}>
                  <EditCalendarIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
            {targets.length > 0 && (
              <Tooltip title="Change status">
                <span>
                  <IconButton
                    aria-label={`Change status of appointment of ${a.patientName}`}
                    size="small"
                    disabled={statusUpdatingId === a.id}
                    onClick={(event) => setMenu({ anchor: event.currentTarget, appointment: a })}
                  >
                    {statusUpdatingId === a.id ? <CircularProgress size={18} /> : <MoreVertIcon fontSize="small" />}
                  </IconButton>
                </span>
              </Tooltip>
            )}
            {canDelete && (
              <Tooltip title="Delete appointment">
                <IconButton aria-label={`Delete appointment of ${a.patientName}`} size="small" color="error" onClick={() => setToDelete(a)}>
                  <DeleteOutlineIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </Box>
        );
      },
    },
  ];

  const hasFilters = !!(query.q || query.status || query.date || query.doctorId || query.patientId);
  const clearFilters = () => {
    setDoctorOption(null);
    load({ q: '', status: '', date: '', doctorId: '', patientId: '', page: 0 });
  };

  return (
    <>
      <PageHeader
        title={isDoctor ? 'My Appointments' : 'Appointments'}
        subtitle={isDoctor ? 'Appointments assigned to you.' : 'Schedule, reschedule and track appointments.'}
        actions={canSchedule && <Button variant="contained" startIcon={<AddIcon />} onClick={() => openForm(null)}>Schedule appointment</Button>}
      />

      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 2, alignItems: 'center' }}>
        <SearchField value={query.q ?? ''} onSearch={(q) => load({ q, page: 0 })} placeholder="Patient, doctor or reason" label="Search appointments" />
        {!isDoctor && (
          <Box sx={{ minWidth: 240 }}>
            <DoctorAutocomplete
              label="Doctor"
              size="small"
              value={query.doctorId}
              initialOption={doctorOption}
              onChange={(id) => load({ doctorId: id ?? '', page: 0 })}
            />
          </Box>
        )}
        <TextField
          size="small"
          type="date"
          label="Date"
          value={query.date ?? ''}
          onChange={(e) => load({ date: e.target.value, page: 0 })}
          slotProps={{ inputLabel: { shrink: true } }}
          sx={{ minWidth: 160 }}
        />
        <TextField select size="small" label="Status" value={query.status ?? ''} onChange={(e) => load({ status: e.target.value as AppointmentQuery['status'], page: 0 })} sx={{ minWidth: 150 }}>
          <MenuItem value="">All</MenuItem>
          {APPOINTMENT_STATUSES.map((s) => <MenuItem key={s} value={s}>{humanize(s)}</MenuItem>)}
        </TextField>
        {hasFilters && <Button onClick={clearFilters}>Clear filters</Button>}
      </Box>

      <DataTable<Appointment>
        ariaLabel="Appointments"
        columns={columns}
        rows={list.items}
        getRowId={(a) => a.id}
        loading={list.loading}
        loaded={list.loaded}
        error={list.error}
        page={list.page}
        rowsPerPage={query.size}
        totalElements={list.totalElements}
        onPageChange={(page) => load({ page })}
        onRowsPerPageChange={(size) => load({ size, page: 0 })}
        sort={query.sort}
        onSortChange={(field, direction) =>
          load({ sort: field === 'appointmentDate' ? [`appointmentDate,${direction}`, `appointmentTime,${direction}`] : `${field},${direction}`, page: 0 })
        }
        onRetry={() => load()}
        emptyTitle={hasFilters ? 'No appointments match your filters' : 'No appointments yet'}
        emptyDescription={hasFilters ? 'Try different filters or clear them.' : canSchedule ? 'Schedule the first appointment to get started.' : undefined}
        emptyAction={canSchedule && !hasFilters ? <Button variant="contained" startIcon={<AddIcon />} onClick={() => openForm(null)}>Schedule appointment</Button> : undefined}
      />

      <Menu anchorEl={menu?.anchor} open={!!menu} onClose={() => setMenu(null)}>
        {menu &&
          allowedStatusTargets(role, menu.appointment.status).map((status) => (
            <MenuItem key={status} onClick={() => changeStatus(menu.appointment, status)} sx={status === 'CANCELLED' ? { color: 'error.main' } : undefined}>
              {STATUS_ACTION_LABEL[status]}
            </MenuItem>
          ))}
      </Menu>

      {formOpen && <AppointmentFormDialog open={formOpen} appointment={editing} onClose={closeForm} />}

      <ConfirmDialog
        open={!!toCancel}
        title="Cancel this appointment?"
        message={`The appointment of ${toCancel?.patientName ?? 'the patient'} on ${formatDate(toCancel?.appointmentDate)} at ${formatTime(toCancel?.appointmentTime)} will be marked as Cancelled and the time slot becomes free.`}
        confirmLabel="Cancel appointment"
        destructive
        onCancel={() => setToCancel(null)}
        onConfirm={() => {
          if (toCancel) dispatch(updateAppointmentStatusRequest({ id: toCancel.id, status: 'CANCELLED' }));
          setToCancel(null);
        }}
      />
      <ConfirmDialog
        open={!!toDelete}
        title="Delete appointment?"
        message="This permanently removes the appointment. Appointments that have an invoice cannot be deleted - cancel them instead."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={() => toDelete && dispatch(deleteAppointmentRequest(toDelete.id))}
      />
    </>
  );
}
