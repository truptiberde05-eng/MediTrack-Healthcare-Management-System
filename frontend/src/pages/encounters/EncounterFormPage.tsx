import { yupResolver } from '@hookform/resolvers/yup';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Alert, Box, Button, Card, CardContent, TextField, Typography } from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm, type Path } from 'react-hook-form';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { DoctorAutocomplete, PatientAutocomplete, type EntityOption } from '../../components/common/EntityAutocomplete';
import { ControlledTextField } from '../../components/common/FormFields';
import ErrorMessage from '../../components/common/ErrorMessage';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PageHeader from '../../components/common/PageHeader';
import { clearEncounterSelected, fetchEncounterRequest, saveEncounterRequest } from '../../features/encounters/encountersSlice';
import { patientService } from '../../services/patientService';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import type { Encounter } from '../../types';
import { todayISO } from '../../utils/format';
import { encounterSchema, type EncounterFormValues } from '../../validation/schemas';

function toFormValues(encounter: Encounter | null, patientId?: number): Partial<EncounterFormValues> {
  if (!encounter) {
    return {
      patientId,
      doctorId: undefined,
      encounterDate: todayISO(),
      chiefComplaint: '',
      symptoms: '',
      diagnosis: '',
      clinicalNotes: '',
      treatmentPlan: '',
      prescriptionNotes: '',
      followUpDate: '',
    };
  }
  return {
    patientId: encounter.patientId,
    doctorId: encounter.doctorId,
    encounterDate: encounter.encounterDate,
    chiefComplaint: encounter.chiefComplaint,
    symptoms: encounter.symptoms ?? '',
    diagnosis: encounter.diagnosis ?? '',
    clinicalNotes: encounter.clinicalNotes ?? '',
    treatmentPlan: encounter.treatmentPlan ?? '',
    prescriptionNotes: encounter.prescriptionNotes ?? '',
    followUpDate: encounter.followUpDate ?? '',
  };
}

/** Create (/encounters/new) or edit (/encounters/:id/edit) a clinical encounter. */
export default function EncounterFormPage() {
  const { id } = useParams();
  const editId = id ? Number(id) : undefined;
  const isEdit = editId !== undefined;
  const [searchParams] = useSearchParams();
  const presetPatient = Number(searchParams.get('patientId')) || undefined;
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const role = useAppSelector((state) => state.auth.user?.role);
  const { selected, detailLoading, detailError, saveStatus, saveError, fieldErrors } = useAppSelector((state) => state.encounters);
  const saving = saveStatus === 'saving';
  const [presetOption, setPresetOption] = useState<EntityOption | null>(null);
  const submitted = useRef(false);

  const { control, handleSubmit, reset, setError } = useForm<EncounterFormValues>({
    resolver: yupResolver(encounterSchema),
    defaultValues: toFormValues(null, presetPatient),
    mode: 'onTouched',
  });

  useEffect(() => {
    if (isEdit) dispatch(fetchEncounterRequest(editId));
    else dispatch(clearEncounterSelected());
    return () => {
      dispatch(clearEncounterSelected());
    };
  }, [dispatch, isEdit, editId]);

  useEffect(() => {
    if (isEdit && selected && selected.id === editId) reset(toFormValues(selected));
  }, [isEdit, selected, editId, reset]);

  // New encounter opened from a patient page: show that patient's name in the field.
  useEffect(() => {
    if (!isEdit && presetPatient) {
      patientService
        .get(presetPatient)
        .then((p) => setPresetOption({ id: p.id, label: `${p.fullName} (${p.patientCode})` }))
        .catch(() => undefined);
    }
  }, [isEdit, presetPatient]);

  useEffect(() => {
    if (fieldErrors) {
      Object.entries(fieldErrors).forEach(([field, message]) => setError(field as Path<EncounterFormValues>, { type: 'server', message }));
    }
  }, [fieldErrors, setError]);

  useEffect(() => {
    if (submitted.current && saveStatus === 'succeeded') {
      submitted.current = false;
      navigate('/encounters');
    }
  }, [saveStatus, navigate]);

  const onSubmit = (values: EncounterFormValues) => {
    if (role === 'ADMIN' && !values.doctorId) {
      setError('doctorId', { type: 'manual', message: 'Doctor is required' });
      return;
    }
    submitted.current = true;
    const orNull = (text: string) => (text.trim() ? text.trim() : null);
    dispatch(
      saveEncounterRequest({
        id: editId,
        data: {
          patientId: values.patientId,
          doctorId: values.doctorId ?? null,
          encounterDate: values.encounterDate,
          chiefComplaint: values.chiefComplaint.trim(),
          symptoms: orNull(values.symptoms),
          diagnosis: orNull(values.diagnosis),
          clinicalNotes: orNull(values.clinicalNotes),
          treatmentPlan: orNull(values.treatmentPlan),
          prescriptionNotes: orNull(values.prescriptionNotes),
          followUpDate: values.followUpDate || null,
        },
      }),
    );
  };

  if (isEdit && (!Number.isInteger(editId) || (editId as number) <= 0)) {
    return <ErrorMessage message="This encounter link is not valid." title="Invalid encounter" />;
  }
  if (isEdit && detailLoading) return <LoadingSpinner label="Loading encounter..." />;
  if (isEdit && detailError) return <ErrorMessage message={detailError} onRetry={() => dispatch(fetchEncounterRequest(editId))} title="Could not load this encounter" />;
  if (isEdit && (!selected || selected.id !== editId)) return <LoadingSpinner label="Loading encounter..." />;

  return (
    <>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)} sx={{ mb: 1 }}>
        Back
      </Button>
      <PageHeader title={isEdit ? 'Edit clinical encounter' : 'New clinical encounter'} subtitle="Record the consultation: symptoms, diagnosis, notes and treatment plan." />
      <Card>
        <CardContent>
          {saveError && (
            <Alert severity="error" sx={{ mb: 2 }} role="alert">
              {fieldErrors ? 'Please correct the highlighted fields.' : saveError}
            </Alert>
          )}
          <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate sx={{ display: 'grid', gap: 2.5 }}>
            <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' } }}>
              {isEdit && selected ? (
                <>
                  <TextField label="Patient" value={`${selected.patientName} (${selected.patientCode})`} disabled fullWidth />
                  <TextField label="Doctor" value={selected.doctorName} disabled fullWidth />
                </>
              ) : (
                <>
                  <Controller
                    name="patientId"
                    control={control}
                    render={({ field, fieldState }) => (
                      <PatientAutocomplete
                        key={presetOption?.id ?? 'none'}
                        value={field.value}
                        onChange={(value) => field.onChange(value)}
                        initialOption={presetOption}
                        error={!!fieldState.error}
                        helperText={fieldState.error?.message}
                        required
                      />
                    )}
                  />
                  {role === 'ADMIN' ? (
                    <Controller
                      name="doctorId"
                      control={control}
                      render={({ field, fieldState }) => (
                        <DoctorAutocomplete value={field.value} onChange={(value) => field.onChange(value)} error={!!fieldState.error} helperText={fieldState.error?.message} required />
                      )}
                    />
                  ) : (
                    <TextField label="Doctor" value="You (the logged-in doctor)" disabled fullWidth />
                  )}
                </>
              )}
              <ControlledTextField<EncounterFormValues> name="encounterDate" control={control} label="Encounter date" type="date" required slotProps={{ htmlInput: { max: todayISO() } }} />
            </Box>
            <ControlledTextField<EncounterFormValues> name="chiefComplaint" control={control} label="Chief complaint" required />
            <Typography variant="subtitle1">Clinical details</Typography>
            <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' } }}>
              <ControlledTextField<EncounterFormValues> name="symptoms" control={control} label="Symptoms" multiline minRows={3} />
              <ControlledTextField<EncounterFormValues> name="diagnosis" control={control} label="Diagnosis" multiline minRows={3} />
              <ControlledTextField<EncounterFormValues> name="clinicalNotes" control={control} label="Clinical notes" multiline minRows={3} />
              <ControlledTextField<EncounterFormValues> name="treatmentPlan" control={control} label="Treatment plan" multiline minRows={3} />
              <ControlledTextField<EncounterFormValues> name="prescriptionNotes" control={control} label="Prescription notes" multiline minRows={3} />
              <ControlledTextField<EncounterFormValues> name="followUpDate" control={control} label="Follow-up date" type="date" />
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
              <Button onClick={() => navigate(-1)} disabled={saving}>Cancel</Button>
              <Button type="submit" variant="contained" disabled={saving}>
                {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Save encounter'}
              </Button>
            </Box>
          </Box>
        </CardContent>
      </Card>
    </>
  );
}
