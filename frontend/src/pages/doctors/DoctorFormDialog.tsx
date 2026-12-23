import { yupResolver } from '@hookform/resolvers/yup';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import { useEffect } from 'react';
import { useForm, type Path } from 'react-hook-form';
import { ControlledSelect, ControlledTextField } from '../../components/common/FormFields';
import { saveDoctorRequest } from '../../features/doctors/doctorsSlice';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import type { Doctor, DoctorStatus } from '../../types';
import { humanize } from '../../utils/format';
import { DOCTOR_STATUSES, doctorSchema, type DoctorFormValues } from '../../validation/schemas';

interface Props {
  open: boolean;
  doctor: Doctor | null; // null = add a new doctor
  onClose: () => void;
}

const EMPTY: DoctorFormValues = {
  fullName: '',
  email: '',
  phone: '',
  specialization: '',
  qualification: '',
  experienceYears: 0,
  availability: '',
  status: 'ACTIVE',
};

function toFormValues(doctor: Doctor | null): DoctorFormValues {
  if (!doctor) return EMPTY;
  return {
    fullName: doctor.fullName,
    email: doctor.email,
    phone: doctor.phone,
    specialization: doctor.specialization,
    qualification: doctor.qualification,
    experienceYears: doctor.experienceYears,
    availability: doctor.availability,
    status: doctor.status,
  };
}

export default function DoctorFormDialog({ open, doctor, onClose }: Props) {
  const dispatch = useAppDispatch();
  const { saveStatus, saveError, fieldErrors } = useAppSelector((state) => state.doctors);
  const saving = saveStatus === 'saving';

  const { control, handleSubmit, reset, setError } = useForm<DoctorFormValues>({
    resolver: yupResolver(doctorSchema),
    defaultValues: toFormValues(doctor),
    mode: 'onTouched',
  });

  useEffect(() => {
    if (open) reset(toFormValues(doctor));
  }, [open, doctor, reset]);

  useEffect(() => {
    if (fieldErrors) {
      Object.entries(fieldErrors).forEach(([field, message]) => setError(field as Path<DoctorFormValues>, { type: 'server', message }));
    }
  }, [fieldErrors, setError]);

  useEffect(() => {
    if (open && saveStatus === 'succeeded') onClose();
  }, [open, saveStatus, onClose]);

  const onSubmit = (values: DoctorFormValues) => {
    dispatch(
      saveDoctorRequest({
        id: doctor?.id,
        data: {
          fullName: values.fullName.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
          specialization: values.specialization.trim(),
          qualification: values.qualification.trim(),
          experienceYears: values.experienceYears,
          availability: values.availability.trim(),
          status: values.status as DoctorStatus,
        },
      }),
    );
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="md" scroll="paper">
      <DialogTitle>{doctor ? `Edit doctor - ${doctor.fullName}` : 'Add new doctor'}</DialogTitle>
      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogContent dividers>
          {saveError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {fieldErrors ? 'Please correct the highlighted fields.' : saveError}
            </Alert>
          )}
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' } }}>
            <ControlledTextField<DoctorFormValues> name="fullName" control={control} label="Full name" required autoFocus />
            <ControlledTextField<DoctorFormValues>
              name="email"
              control={control}
              label="Email"
              type="email"
              required
              helperText="Use the same email as the doctor's login account so the two are linked."
            />
            <ControlledTextField<DoctorFormValues> name="phone" control={control} label="Phone" required />
            <ControlledTextField<DoctorFormValues> name="specialization" control={control} label="Specialisation" required />
            <ControlledTextField<DoctorFormValues> name="qualification" control={control} label="Qualification" required />
            <ControlledTextField<DoctorFormValues> name="experienceYears" control={control} label="Experience (years)" type="number" required slotProps={{ htmlInput: { min: 0, max: 60 } }} />
            <ControlledTextField<DoctorFormValues> name="availability" control={control} label="Availability" required placeholder="Mon-Fri 09:00-17:00" />
            <ControlledSelect<DoctorFormValues> name="status" control={control} label="Status" options={DOCTOR_STATUSES.map((s) => ({ value: s, label: humanize(s) }))} />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Saving...' : doctor ? 'Save changes' : 'Add doctor'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
