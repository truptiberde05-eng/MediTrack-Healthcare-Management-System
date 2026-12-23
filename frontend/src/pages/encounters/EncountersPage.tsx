import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { Box, Button, IconButton, TextField, Tooltip, Typography } from '@mui/material';
import { useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { type Column } from '../../components/common/DataTable';
import { DoctorAutocomplete } from '../../components/common/EntityAutocomplete';
import PageHeader from '../../components/common/PageHeader';
import SearchField from '../../components/common/SearchField';
import { fetchEncountersRequest, resetEncounterSave } from '../../features/encounters/encountersSlice';
import { hasPermission } from '../../routes/permissions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import type { Encounter, EncounterQuery } from '../../types';
import { formatDate } from '../../utils/format';

export default function EncountersPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const role = useAppSelector((state) => state.auth.user?.role);
  const { list, query } = useAppSelector((state) => state.encounters);
  const canWrite = hasPermission(role, 'encounters.write');
  const isDoctor = role === 'DOCTOR';

  const load = useCallback((changes: Partial<EncounterQuery> = {}) => dispatch(fetchEncountersRequest({ ...query, ...changes })), [dispatch, query]);

  useEffect(() => {
    dispatch(fetchEncountersRequest(query));
  }, []);

  const newEncounter = () => {
    dispatch(resetEncounterSave());
    navigate('/encounters/new');
  };

  const columns: Column<Encounter>[] = [
    { id: 'date', label: 'Date', sortField: 'encounterDate', render: (e) => formatDate(e.encounterDate) },
    {
      id: 'patient',
      label: 'Patient',
      render: (e) => (
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{e.patientName}</Typography>
          <Typography variant="caption" color="text.secondary">{e.patientCode}</Typography>
        </Box>
      ),
    },
    ...(isDoctor ? [] : [{ id: 'doctor', label: 'Doctor', hideOnMobile: true, render: (e: Encounter) => e.doctorName }]),
    { id: 'complaint', label: 'Chief complaint', sortField: 'chiefComplaint', render: (e) => e.chiefComplaint },
    { id: 'diagnosis', label: 'Diagnosis', hideOnMobile: true, render: (e) => e.diagnosis ?? '-' },
    { id: 'followUp', label: 'Follow-up', hideOnMobile: true, render: (e) => formatDate(e.followUpDate) },
    {
      id: 'actions',
      label: 'Actions',
      align: 'right',
      render: (e) => (
        <Box sx={{ whiteSpace: 'nowrap' }} onClick={(event) => event.stopPropagation()}>
          <Tooltip title="View encounter">
            <IconButton aria-label={`View encounter of ${e.patientName}`} size="small" onClick={() => navigate(`/encounters/${e.id}`)}>
              <VisibilityOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          {canWrite && (
            <Tooltip title="Edit encounter">
              <IconButton aria-label={`Edit encounter of ${e.patientName}`} size="small" onClick={() => { dispatch(resetEncounterSave()); navigate(`/encounters/${e.id}/edit`); }}>
                <EditOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      ),
    },
  ];

  const hasFilters = !!(query.q || query.from || query.to || query.doctorId);

  return (
    <>
      <PageHeader
        title="Clinical Encounters"
        subtitle={isDoctor ? 'Your consultation records.' : 'Consultation records written by doctors.'}
        actions={canWrite && <Button variant="contained" startIcon={<AddIcon />} onClick={newEncounter}>New encounter</Button>}
      />
      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 2, alignItems: 'center' }}>
        <SearchField value={query.q ?? ''} onSearch={(q) => load({ q, page: 0 })} placeholder="Patient, complaint or diagnosis" label="Search encounters" />
        {!isDoctor && (
          <Box sx={{ minWidth: 240 }}>
            <DoctorAutocomplete label="Doctor" size="small" value={query.doctorId} onChange={(id) => load({ doctorId: id ?? '', page: 0 })} />
          </Box>
        )}
        <TextField size="small" type="date" label="From" value={query.from ?? ''} onChange={(e) => load({ from: e.target.value, page: 0 })} slotProps={{ inputLabel: { shrink: true } }} sx={{ minWidth: 150 }} />
        <TextField size="small" type="date" label="To" value={query.to ?? ''} onChange={(e) => load({ to: e.target.value, page: 0 })} slotProps={{ inputLabel: { shrink: true } }} sx={{ minWidth: 150 }} />
        {hasFilters && <Button onClick={() => load({ q: '', from: '', to: '', doctorId: '', page: 0 })}>Clear filters</Button>}
      </Box>
      <DataTable<Encounter>
        ariaLabel="Clinical encounters"
        columns={columns}
        rows={list.items}
        getRowId={(e) => e.id}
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
        onRowClick={(e) => navigate(`/encounters/${e.id}`)}
        emptyTitle={hasFilters ? 'No encounters match your filters' : 'No encounters recorded yet'}
        emptyDescription={hasFilters ? 'Try different filters or clear them.' : canWrite ? 'Create the first encounter to document a consultation.' : undefined}
        emptyAction={canWrite && !hasFilters ? <Button variant="contained" startIcon={<AddIcon />} onClick={newEncounter}>New encounter</Button> : undefined}
      />
    </>
  );
}
