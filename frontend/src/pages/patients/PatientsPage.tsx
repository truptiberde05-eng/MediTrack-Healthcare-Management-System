import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { Box, Button, IconButton, MenuItem, TextField, Tooltip, Typography } from '@mui/material';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import DataTable, { type Column } from '../../components/common/DataTable';
import PageHeader from '../../components/common/PageHeader';
import SearchField from '../../components/common/SearchField';
import StatusChip from '../../components/common/StatusChip';
import { deletePatientRequest, fetchPatientsRequest, resetPatientSave } from '../../features/patients/patientsSlice';
import { hasPermission } from '../../routes/permissions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import type { Patient, PatientQuery } from '../../types';
import { formatDate, humanize } from '../../utils/format';
import { GENDERS, PATIENT_STATUSES } from '../../validation/schemas';
import PatientFormDialog from './PatientFormDialog';

export default function PatientsPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const role = useAppSelector((state) => state.auth.user?.role);
  const { list, query, deleting } = useAppSelector((state) => state.patients);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Patient | null>(null);
  const [toDelete, setToDelete] = useState<Patient | null>(null);

  const canCreate = hasPermission(role, 'patients.create');
  const canEdit = hasPermission(role, 'patients.edit');
  const canDelete = hasPermission(role, 'patients.delete');
  const isDoctor = role === 'DOCTOR';

  const load = useCallback((changes: Partial<PatientQuery> = {}) => dispatch(fetchPatientsRequest({ ...query, ...changes })), [dispatch, query]);

  useEffect(() => {
    dispatch(fetchPatientsRequest(query));
    // Load once when the page opens; later changes are made by the handlers below.
  }, []);

  const closeForm = useCallback(() => setFormOpen(false), []);
  const openForm = (patient: Patient | null) => {
    dispatch(resetPatientSave());
    setEditing(patient);
    setFormOpen(true);
  };

  // Close the delete dialog when the request has finished (success or failure; the saga shows the message).
  const wasDeleting = useRef(false);
  useEffect(() => {
    if (wasDeleting.current && !deleting) setToDelete(null);
    wasDeleting.current = deleting;
  }, [deleting]);

  const columns: Column<Patient>[] = [
    { id: 'code', label: 'ID', sortField: 'id', render: (p) => <Typography variant="body2" sx={{ fontWeight: 600 }}>{p.patientCode}</Typography> },
    {
      id: 'name',
      label: 'Name',
      sortField: 'lastName',
      render: (p) => (
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{p.fullName}</Typography>
          <Typography variant="caption" color="text.secondary">{p.email}</Typography>
        </Box>
      ),
    },
    { id: 'age', label: 'Age', sortField: 'dateOfBirth', render: (p) => `${p.age} yrs`, hideOnMobile: true },
    { id: 'gender', label: 'Gender', sortField: 'gender', render: (p) => humanize(p.gender), hideOnMobile: true },
    { id: 'phone', label: 'Phone', render: (p) => p.phone, hideOnMobile: true },
    { id: 'blood', label: 'Blood', render: (p) => p.bloodGroup ?? '-', hideOnMobile: true },
    { id: 'registered', label: 'Registered', sortField: 'registrationDate', render: (p) => formatDate(p.registrationDate), hideOnMobile: true },
    { id: 'status', label: 'Status', sortField: 'status', render: (p) => <StatusChip status={p.status} /> },
    {
      id: 'actions',
      label: 'Actions',
      align: 'right',
      render: (p) => (
        <Box sx={{ whiteSpace: 'nowrap' }} onClick={(event) => event.stopPropagation()}>
          <Tooltip title="View patient">
            <IconButton aria-label={`View ${p.fullName}`} size="small" onClick={() => navigate(`/patients/${p.id}`)}>
              <VisibilityOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          {canEdit && (
            <Tooltip title="Edit patient">
              <IconButton aria-label={`Edit ${p.fullName}`} size="small" onClick={() => openForm(p)}>
                <EditOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
          {canDelete && (
            <Tooltip title="Delete patient">
              <IconButton aria-label={`Delete ${p.fullName}`} size="small" color="error" onClick={() => setToDelete(p)}>
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      ),
    },
  ];

  const hasFilters = !!(query.q || query.status || query.gender);

  return (
    <>
      <PageHeader
        title={isDoctor ? 'My Patients' : 'Patients'}
        subtitle={isDoctor ? 'Patients who have an appointment or encounter with you.' : 'Register, search and manage patient records.'}
        actions={
          canCreate && (
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => openForm(null)}>
              Register patient
            </Button>
          )
        }
      />

      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 2, alignItems: 'center' }}>
        <SearchField value={query.q ?? ''} onSearch={(q) => load({ q, page: 0 })} placeholder="Name, patient ID, email or phone" label="Search patients" />
        <TextField select size="small" label="Status" value={query.status ?? ''} onChange={(e) => load({ status: e.target.value as PatientQuery['status'], page: 0 })} sx={{ minWidth: 140 }}>
          <MenuItem value="">All</MenuItem>
          {PATIENT_STATUSES.map((s) => <MenuItem key={s} value={s}>{humanize(s)}</MenuItem>)}
        </TextField>
        <TextField select size="small" label="Gender" value={query.gender ?? ''} onChange={(e) => load({ gender: e.target.value as PatientQuery['gender'], page: 0 })} sx={{ minWidth: 140 }}>
          <MenuItem value="">All</MenuItem>
          {GENDERS.map((g) => <MenuItem key={g} value={g}>{humanize(g)}</MenuItem>)}
        </TextField>
        {hasFilters && (
          <Button onClick={() => load({ q: '', status: '', gender: '', page: 0 })}>Clear filters</Button>
        )}
      </Box>

      <DataTable<Patient>
        ariaLabel="Patients"
        columns={columns}
        rows={list.items}
        getRowId={(p) => p.id}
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
        onRowClick={(p) => navigate(`/patients/${p.id}`)}
        emptyTitle={hasFilters ? 'No patients match your search' : isDoctor ? 'No patients assigned to you yet' : 'No patients registered yet'}
        emptyDescription={hasFilters ? 'Try a different name or clear the filters.' : canCreate ? 'Register the first patient to get started.' : undefined}
        emptyAction={canCreate && !hasFilters ? <Button variant="contained" startIcon={<AddIcon />} onClick={() => openForm(null)}>Register patient</Button> : undefined}
      />

      {formOpen && <PatientFormDialog open={formOpen} patient={editing} onClose={closeForm} />}
      <ConfirmDialog
        open={!!toDelete}
        title="Delete patient?"
        message={`This permanently deletes ${toDelete?.fullName ?? 'this patient'}. Patients who already have appointments, clinical or billing records cannot be deleted - set them to Inactive instead.`}
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={() => toDelete && dispatch(deletePatientRequest(toDelete.id))}
      />
    </>
  );
}
