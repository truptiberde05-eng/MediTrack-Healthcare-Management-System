import { yupResolver } from '@hookform/resolvers/yup';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import { useEffect } from 'react';
import { useForm, type Path } from 'react-hook-form';
import { ControlledSelect, ControlledTextField } from '../../components/common/FormFields';
import { savePatientRequest } from '../../features/patients/patientsSlice';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import type { Gender, Patient, PatientStatus } from '../../types';
import { humanize, todayISO } from '../../utils/format';
import { BLOOD_GROUPS, GENDERS, PATIENT_STATUSES, patientSchema, type PatientFormValues } from '../../validation/schemas';

interface Props {
  open: boolean;
  patient: Patient | null; // null = register a new patient
  onClose: () => void;
}

const EMPTY: PatientFormValues = {
  firstName: '',
  lastName: '',
  dateOfBirth: '',
  gender: '' as PatientFormValues['gender'],
  phone: '',
  email: '',
  bloodGroup: '',
  address: '',
  emergencyContactName: '',
  emergencyContactPhone: '',
  status: 'ACTIVE',
};

function toFormValues(patient: Patient | null): PatientFormValues {
  if (!patient) return EMPTY;
  return {
    firstName: patient.firstName,
    lastName: patient.lastName,
    dateOfBirth: patient.dateOfBirth,
    gender: patient.gender,
    phone: patient.phone,
    email: patient.email,
    bloodGroup: patient.bloodGroup ?? '',
    address: patient.address,
    emergencyContactName: patient.emergencyContactName,
    emergencyContactPhone: patient.emergencyContactPhone,
    status: patient.status,
  };
}

/** Register / edit a patient. Validation: Yup in the browser, Bean Validation again in the backend. */
export default function PatientFormDialog({ open, patient, onClose }: Props) {
  const dispatch = useAppDispatch();
  const { saveStatus, saveError, fieldErrors } = useAppSelector((state) => state.patients);
  const saving = saveStatus === 'saving';

  const { control, handleSubmit, reset, setError } = useForm<PatientFormValues>({
    resolver: yupResolver(patientSchema),
    defaultValues: toFormValues(patient),
    mode: 'onTouched',
  });

  useEffect(() => {
    if (open) reset(toFormValues(patient));
  }, [open, patient, reset]);

  // Show validation messages that came back from the server next to the matching fields.
  useEffect(() => {
    if (fieldErrors) {
      Object.entries(fieldErrors).forEach(([field, message]) => setError(field as Path<PatientFormValues>, { type: 'server', message }));
    }
  }, [fieldErrors, setError]);

  // Close the dialog once the saga reports that the save worked.
  useEffect(() => {
    if (open && saveStatus === 'succeeded') onClose();
  }, [open, saveStatus, onClose]);

  const onSubmit = (values: PatientFormValues) => {
    dispatch(
      savePatientRequest({
        id: patient?.id,
        data: {
          firstName: values.firstName.trim(),
          lastName: values.lastName.trim(),
          dateOfBirth: values.dateOfBirth,
          gender: values.gender as Gender,
          phone: values.phone.trim(),
          email: values.email.trim(),
          bloodGroup: values.bloodGroup || null,
          address: values.address.trim(),
          emergencyContactName: values.emergencyContactName.trim(),
          emergencyContactPhone: values.emergencyContactPhone.trim(),
          status: values.status as PatientStatus,
        },
      }),
    );
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="md" scroll="paper">
      <DialogTitle>{patient ? `Edit patient - ${patient.fullName}` : 'Register new patient'}</DialogTitle>
      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogContent dividers>
          {saveError && !fieldErrors && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {saveError}
            </Alert>
          )}
          {saveError && fieldErrors && (
            <Alert severity="error" sx={{ mb: 2 }}>
              Please correct the highlighted fields.
            </Alert>
          )}
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' } }}>
            <ControlledTextField<PatientFormValues> name="firstName" control={control} label="First name" required autoFocus />
            <ControlledTextField<PatientFormValues> name="lastName" control={control} label="Last name" required />
            <ControlledTextField<PatientFormValues> name="dateOfBirth" control={control} label="Date of birth" type="date" required slotProps={{ htmlInput: { max: todayISO() } }} />
            <ControlledSelect<PatientFormValues> name="gender" control={control} label="Gender" required options={GENDERS.map((g) => ({ value: g, label: humanize(g) }))} />
            <ControlledTextField<PatientFormValues> name="phone" control={control} label="Phone" required placeholder="9876543210" />
            <ControlledTextField<PatientFormValues> name="email" control={control} label="Email" type="email" required />
            <ControlledSelect<PatientFormValues> name="bloodGroup" control={control} label="Blood group" allowEmpty options={BLOOD_GROUPS.map((b) => ({ value: b, label: b }))} />
            <ControlledSelect<PatientFormValues> name="status" control={control} label="Status" options={PATIENT_STATUSES.map((s) => ({ value: s, label: humanize(s) }))} />
            <Box sx={{ gridColumn: { sm: '1 / -1' } }}>
              <ControlledTextField<PatientFormValues> name="address" control={control} label="Address" required multiline minRows={2} />
            </Box>
            <ControlledTextField<PatientFormValues> name="emergencyContactName" control={control} label="Emergency contact name" required />
            <ControlledTextField<PatientFormValues> name="emergencyContactPhone" control={control} label="Emergency contact phone" required />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Saving...' : patient ? 'Save changes' : 'Register patient'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
