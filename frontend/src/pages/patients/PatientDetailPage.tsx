import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import NoteAddOutlinedIcon from '@mui/icons-material/NoteAddOutlined';
import { Box, Button, Card, CardContent, Chip, Tab, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tabs, Typography } from '@mui/material';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PageHeader from '../../components/common/PageHeader';
import StatusChip from '../../components/common/StatusChip';
import { fetchPatientHistoryRequest, fetchPatientRequest, resetPatientSave } from '../../features/patients/patientsSlice';
import { hasPermission } from '../../routes/permissions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import type { Patient } from '../../types';
import { formatCurrency, formatDate, formatTime, humanize } from '../../utils/format';
import PatientFormDialog from './PatientFormDialog';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body1">{children || '-'}</Typography>
    </Box>
  );
}

function Overview({ patient }: { patient: Patient }) {
  return (
    <Card>
      <CardContent sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' } }}>
        <Field label="Patient ID">{patient.patientCode}</Field>
        <Field label="Date of birth">{`${formatDate(patient.dateOfBirth)} (${patient.age} years)`}</Field>
        <Field label="Gender">{humanize(patient.gender)}</Field>
        <Field label="Phone">{patient.phone}</Field>
        <Field label="Email">{patient.email}</Field>
        <Field label="Blood group">{patient.bloodGroup}</Field>
        <Box sx={{ gridColumn: { lg: 'span 3' } }}>
          <Field label="Address">{patient.address}</Field>
        </Box>
        <Field label="Emergency contact">{`${patient.emergencyContactName} - ${patient.emergencyContactPhone}`}</Field>
        <Field label="Registered on">{formatDate(patient.registrationDate)}</Field>
        <Field label="Status">
          <StatusChip status={patient.status} />
        </Field>
      </CardContent>
    </Card>
  );
}

export default function PatientDetailPage() {
  const { id } = useParams();
  const patientId = Number(id);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const role = useAppSelector((state) => state.auth.user?.role);
  const { selected, detailLoading, detailError, history, historyLoading, historyError } = useAppSelector((state) => state.patients);
  const [tab, setTab] = useState('overview');
  const [formOpen, setFormOpen] = useState(false);

  const canEdit = hasPermission(role, 'patients.edit');
  const canSeeEncounters = hasPermission(role, 'encounters.view');
  const canSeeBilling = hasPermission(role, 'billing.view');
  const canWriteEncounter = hasPermission(role, 'encounters.write');

  const load = useCallback(() => {
    dispatch(fetchPatientRequest(patientId));
    dispatch(fetchPatientHistoryRequest(patientId));
  }, [dispatch, patientId]);

  useEffect(() => {
    if (Number.isInteger(patientId) && patientId > 0) load();
  }, [load, patientId]);

  const closeForm = useCallback(() => {
    setFormOpen(false);
    dispatch(fetchPatientHistoryRequest(patientId));
  }, [dispatch, patientId]);

  if (!Number.isInteger(patientId) || patientId <= 0) {
    return <ErrorMessage message="This patient link is not valid." title="Invalid patient" />;
  }
  if (detailLoading && !selected) return <LoadingSpinner label="Loading patient..." />;
  if (detailError) return <ErrorMessage message={detailError} onRetry={load} title="Could not load this patient" />;
  if (!selected || selected.id !== patientId) return <LoadingSpinner label="Loading patient..." />;

  const appointments = history?.appointments ?? [];
  const encounters = history?.encounters ?? [];
  const invoices = history?.invoices ?? [];

  return (
    <>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/patients')} sx={{ mb: 1 }}>
        Back to patients
      </Button>
      <PageHeader
        title={selected.fullName}
        subtitle={`${selected.patientCode} - ${selected.age} years - ${humanize(selected.gender)}`}
        actions={
          <>
            {canWriteEncounter && (
              <Button variant="outlined" startIcon={<NoteAddOutlinedIcon />} component={RouterLink} to={`/encounters/new?patientId=${selected.id}`}>
                New encounter
              </Button>
            )}
            {canEdit && (
              <Button
                variant="contained"
                startIcon={<EditOutlinedIcon />}
                onClick={() => {
                  dispatch(resetPatientSave());
                  setFormOpen(true);
                }}
              >
                Edit
              </Button>
            )}
          </>
        }
      />

      <Tabs value={tab} onChange={(_e, value) => setTab(value)} variant="scrollable" scrollButtons="auto" sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Tab value="overview" label="Overview" />
        <Tab value="appointments" label={`Appointments${history ? ` (${appointments.length})` : ''}`} />
        {canSeeEncounters && <Tab value="encounters" label={`Medical history${history ? ` (${encounters.length})` : ''}`} />}
        {canSeeBilling && <Tab value="billing" label={`Billing${history ? ` (${invoices.length})` : ''}`} />}
      </Tabs>

      {tab === 'overview' && <Overview patient={selected} />}

      {tab !== 'overview' && historyLoading && <LoadingSpinner label="Loading history..." />}
      {tab !== 'overview' && historyError && <ErrorMessage message={historyError} onRetry={() => dispatch(fetchPatientHistoryRequest(patientId))} />}

      {tab === 'appointments' && history && (
        appointments.length === 0 ? (
          <EmptyState title="No appointments yet" description="Appointments booked for this patient will appear here." />
        ) : (
          <TableContainer component={Card}>
            <Table aria-label="Appointment history">
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Time</TableCell>
                  <TableCell>Doctor</TableCell>
                  <TableCell>Reason</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {appointments.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell>{formatDate(a.appointmentDate)}</TableCell>
                    <TableCell>{formatTime(a.appointmentTime)}</TableCell>
                    <TableCell>{a.doctorName}</TableCell>
                    <TableCell>{a.reason}</TableCell>
                    <TableCell><StatusChip status={a.status} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )
      )}

      {tab === 'encounters' && canSeeEncounters && history && (
        encounters.length === 0 ? (
          <EmptyState title="No clinical encounters yet" description="Consultation notes written by doctors will appear here." />
        ) : (
          <Box sx={{ display: 'grid', gap: 2 }}>
            {encounters.map((e) => (
              <Card key={e.id}>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 1 }}>
                    <Typography variant="subtitle1">{e.chiefComplaint}</Typography>
                    <Chip size="small" variant="outlined" label={`${formatDate(e.encounterDate)} - ${e.doctorName}`} />
                  </Box>
                  <Typography variant="body2"><strong>Diagnosis:</strong> {e.diagnosis || '-'}</Typography>
                  <Typography variant="body2"><strong>Treatment plan:</strong> {e.treatmentPlan || '-'}</Typography>
                  <Button component={RouterLink} to={`/encounters/${e.id}`} size="small" sx={{ mt: 1 }}>
                    View full encounter
                  </Button>
                </CardContent>
              </Card>
            ))}
          </Box>
        )
      )}

      {tab === 'billing' && canSeeBilling && history && (
        invoices.length === 0 ? (
          <EmptyState title="No invoices yet" description="Invoices for this patient will appear here." />
        ) : (
          <TableContainer component={Card}>
            <Table aria-label="Billing history">
              <TableHead>
                <TableRow>
                  <TableCell>Invoice</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell align="right">Total</TableCell>
                  <TableCell align="right">Paid</TableCell>
                  <TableCell align="right">Balance</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {invoices.map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell>{inv.invoiceNumber}</TableCell>
                    <TableCell>{formatDate(inv.invoiceDate)}</TableCell>
                    <TableCell align="right">{formatCurrency(inv.totalAmount)}</TableCell>
                    <TableCell align="right">{formatCurrency(inv.amountPaid)}</TableCell>
                    <TableCell align="right">{formatCurrency(inv.balanceDue)}</TableCell>
                    <TableCell><StatusChip status={inv.paymentStatus} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )
      )}

      {formOpen && <PatientFormDialog open={formOpen} patient={selected} onClose={closeForm} />}
    </>
  );
}
