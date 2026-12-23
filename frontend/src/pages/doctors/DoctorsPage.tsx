import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import EventNoteIcon from '@mui/icons-material/EventNoteOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { Box, Button, Divider, Drawer, IconButton, MenuItem, TextField, Tooltip, Typography } from '@mui/material';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import DataTable, { type Column } from '../../components/common/DataTable';
import PageHeader from '../../components/common/PageHeader';
import SearchField from '../../components/common/SearchField';
import StatusChip from '../../components/common/StatusChip';
import { deleteDoctorRequest, fetchDoctorsRequest, resetDoctorSave } from '../../features/doctors/doctorsSlice';
import { hasPermission } from '../../routes/permissions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import type { Doctor, DoctorQuery } from '../../types';
import { humanize } from '../../utils/format';
import { DOCTOR_STATUSES } from '../../validation/schemas';
import DoctorFormDialog from './DoctorFormDialog';

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ mb: 2 }}>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography>{value || '-'}</Typography>
    </Box>
  );
}

export default function DoctorsPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const role = useAppSelector((state) => state.auth.user?.role);
  const { list, query, deleting } = useAppSelector((state) => state.doctors);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Doctor | null>(null);
  const [viewing, setViewing] = useState<Doctor | null>(null);
  const [toDelete, setToDelete] = useState<Doctor | null>(null);
  const canManage = hasPermission(role, 'doctors.manage');

  const load = useCallback((changes: Partial<DoctorQuery> = {}) => dispatch(fetchDoctorsRequest({ ...query, ...changes })), [dispatch, query]);

  useEffect(() => {
    dispatch(fetchDoctorsRequest(query));
  }, []);

  const closeForm = useCallback(() => setFormOpen(false), []);
  const openForm = (doctor: Doctor | null) => {
    dispatch(resetDoctorSave());
    setEditing(doctor);
    setFormOpen(true);
  };

  const wasDeleting = useRef(false);
  useEffect(() => {
    if (wasDeleting.current && !deleting) setToDelete(null);
    wasDeleting.current = deleting;
  }, [deleting]);

  const columns: Column<Doctor>[] = [
    { id: 'code', label: 'ID', sortField: 'id', render: (d) => <Typography variant="body2" sx={{ fontWeight: 600 }}>{d.doctorCode}</Typography> },
    {
      id: 'name',
      label: 'Name',
      sortField: 'fullName',
      render: (d) => (
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{d.fullName}</Typography>
          <Typography variant="caption" color="text.secondary">{d.email}</Typography>
        </Box>
      ),
    },
    { id: 'spec', label: 'Specialisation', sortField: 'specialization', render: (d) => d.specialization },
    { id: 'exp', label: 'Experience', sortField: 'experienceYears', render: (d) => `${d.experienceYears} yrs`, hideOnMobile: true },
    { id: 'avail', label: 'Availability', render: (d) => d.availability, hideOnMobile: true },
    { id: 'status', label: 'Status', sortField: 'status', render: (d) => <StatusChip status={d.status} /> },
    {
      id: 'actions',
      label: 'Actions',
      align: 'right',
      render: (d) => (
        <Box sx={{ whiteSpace: 'nowrap' }} onClick={(event) => event.stopPropagation()}>
          <Tooltip title="View doctor">
            <IconButton aria-label={`View ${d.fullName}`} size="small" onClick={() => setViewing(d)}>
              <VisibilityOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="View appointments">
            <IconButton aria-label={`Appointments of ${d.fullName}`} size="small" onClick={() => navigate(`/appointments?doctorId=${d.id}`)}>
              <EventNoteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          {canManage && (
            <>
              <Tooltip title="Edit doctor">
                <IconButton aria-label={`Edit ${d.fullName}`} size="small" onClick={() => openForm(d)}>
                  <EditOutlinedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
              <Tooltip title="Delete doctor">
                <IconButton aria-label={`Delete ${d.fullName}`} size="small" color="error" onClick={() => setToDelete(d)}>
                  <DeleteOutlineIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </>
          )}
        </Box>
      ),
    },
  ];

  const hasFilters = !!(query.q || query.status);

  return (
    <>
      <PageHeader
        title="Doctors"
        subtitle="Manage doctor profiles and see their appointments."
        actions={canManage && <Button variant="contained" startIcon={<AddIcon />} onClick={() => openForm(null)}>Add doctor</Button>}
      />
      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 2, alignItems: 'center' }}>
        <SearchField value={query.q ?? ''} onSearch={(q) => load({ q, page: 0 })} placeholder="Name, email or specialisation" label="Search doctors" />
        <TextField select size="small" label="Status" value={query.status ?? ''} onChange={(e) => load({ status: e.target.value as DoctorQuery['status'], page: 0 })} sx={{ minWidth: 150 }}>
          <MenuItem value="">All</MenuItem>
          {DOCTOR_STATUSES.map((s) => <MenuItem key={s} value={s}>{humanize(s)}</MenuItem>)}
        </TextField>
        {hasFilters && <Button onClick={() => load({ q: '', status: '', page: 0 })}>Clear filters</Button>}
      </Box>

      <DataTable<Doctor>
        ariaLabel="Doctors"
        columns={columns}
        rows={list.items}
        getRowId={(d) => d.id}
        loading={list.loading}
        loaded={list.loaded}
        error={list.error}
        page={list.page}
        rowsPerPage={query.size}
        totalElements={list.totalElements}
        onPageChange={(page) => load({ page })}
        onRowsPerPageChange={(size) => load({ size, page: 0 })}
        sort={query.sort}
        onSortChange={(field, direction) => load({ sort: `${field},${direction}`, page: 0 })}
        onRetry={() => load()}
        onRowClick={(d) => setViewing(d)}
        emptyTitle={hasFilters ? 'No doctors match your search' : 'No doctors added yet'}
        emptyDescription={hasFilters ? 'Try a different search or clear the filters.' : undefined}
        emptyAction={canManage && !hasFilters ? <Button variant="contained" startIcon={<AddIcon />} onClick={() => openForm(null)}>Add doctor</Button> : undefined}
      />

      <Drawer anchor="right" open={!!viewing} onClose={() => setViewing(null)} PaperProps={{ sx: { width: { xs: '100%', sm: 400 }, p: 3 } }}>
        {viewing && (
          <>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="h6">{viewing.fullName}</Typography>
              <IconButton aria-label="Close" onClick={() => setViewing(null)}><CloseIcon /></IconButton>
            </Box>
            <Box sx={{ mb: 2 }}><StatusChip status={viewing.status} /></Box>
            <Divider sx={{ mb: 2 }} />
            <Detail label="Doctor ID" value={viewing.doctorCode} />
            <Detail label="Specialisation" value={viewing.specialization} />
            <Detail label="Qualification" value={viewing.qualification} />
            <Detail label="Experience" value={`${viewing.experienceYears} years`} />
            <Detail label="Availability" value={viewing.availability} />
            <Detail label="Email" value={viewing.email} />
            <Detail label="Phone" value={viewing.phone} />
            <Button variant="contained" startIcon={<EventNoteIcon />} onClick={() => navigate(`/appointments?doctorId=${viewing.id}`)}>
              View assigned appointments
            </Button>
          </>
        )}
      </Drawer>

      {formOpen && <DoctorFormDialog open={formOpen} doctor={editing} onClose={closeForm} />}
      <ConfirmDialog
        open={!!toDelete}
        title="Delete doctor?"
        message={`This permanently deletes ${toDelete?.fullName ?? 'this doctor'}. Doctors who have appointments or clinical records cannot be deleted - set them to Inactive instead.`}
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={() => toDelete && dispatch(deleteDoctorRequest(toDelete.id))}
      />
    </>
  );
}
