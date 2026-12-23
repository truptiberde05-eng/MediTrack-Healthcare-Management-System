import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { Box, Button, Card, CardContent, Typography } from '@mui/material';
import { useEffect, type ReactNode } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import ErrorMessage from '../../components/common/ErrorMessage';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PageHeader from '../../components/common/PageHeader';
import { clearEncounterSelected, fetchEncounterRequest, resetEncounterSave } from '../../features/encounters/encountersSlice';
import { hasPermission } from '../../routes/permissions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { formatDate } from '../../utils/format';

function Section({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <Box sx={{ mb: 2.5 }}>
      <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.6 }}>
        {title}
      </Typography>
      <Typography sx={{ whiteSpace: 'pre-wrap' }}>{children || '-'}</Typography>
    </Box>
  );
}

export default function EncounterDetailPage() {
  const { id } = useParams();
  const encounterId = Number(id);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const role = useAppSelector((state) => state.auth.user?.role);
  const { selected, detailLoading, detailError } = useAppSelector((state) => state.encounters);
  const canWrite = hasPermission(role, 'encounters.write');

  useEffect(() => {
    if (Number.isInteger(encounterId) && encounterId > 0) dispatch(fetchEncounterRequest(encounterId));
    return () => {
      dispatch(clearEncounterSelected());
    };
  }, [dispatch, encounterId]);

  if (!Number.isInteger(encounterId) || encounterId <= 0) return <ErrorMessage message="This encounter link is not valid." title="Invalid encounter" />;
  if (detailLoading) return <LoadingSpinner label="Loading encounter..." />;
  if (detailError) return <ErrorMessage message={detailError} onRetry={() => dispatch(fetchEncounterRequest(encounterId))} title="Could not load this encounter" />;
  if (!selected || selected.id !== encounterId) return <LoadingSpinner label="Loading encounter..." />;

  return (
    <>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/encounters')} sx={{ mb: 1 }}>
        Back to encounters
      </Button>
      <PageHeader
        title={selected.chiefComplaint}
        subtitle={`${formatDate(selected.encounterDate)} - ${selected.doctorName}`}
        actions={
          canWrite && (
            <Button
              variant="contained"
              startIcon={<EditOutlinedIcon />}
              component={RouterLink}
              to={`/encounters/${selected.id}/edit`}
              onClick={() => dispatch(resetEncounterSave())}
            >
              Edit
            </Button>
          )
        }
      />
      <Card>
        <CardContent>
          <Section title="Patient">
            <RouterLink to={`/patients/${selected.patientId}`}>{`${selected.patientName} (${selected.patientCode})`}</RouterLink>
          </Section>
          <Section title="Symptoms">{selected.symptoms}</Section>
          <Section title="Diagnosis">{selected.diagnosis}</Section>
          <Section title="Clinical notes">{selected.clinicalNotes}</Section>
          <Section title="Treatment plan">{selected.treatmentPlan}</Section>
          <Section title="Prescription notes">{selected.prescriptionNotes}</Section>
          <Section title="Follow-up date">{selected.followUpDate ? formatDate(selected.followUpDate) : undefined}</Section>
          <Typography variant="caption" color="text.secondary">
            Last updated {formatDate(selected.updatedAt)}
          </Typography>
        </CardContent>
      </Card>
    </>
  );
}
