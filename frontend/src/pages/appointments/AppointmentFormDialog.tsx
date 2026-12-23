import { yupResolver } from '@hookform/resolvers/yup';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import { useEffect } from 'react';
import { Controller, useForm, type Path } from 'react-hook-form';
import { DoctorAutocomplete, PatientAutocomplete } from '../../components/common/EntityAutocomplete';
import { ControlledTextField } from '../../components/common/FormFields';
import { saveAppointmentRequest } from '../../features/appointments/appointmentsSlice';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import type { Appointment } from '../../types';
import { toTimeInput, todayISO } from '../../utils/format';
import { appointmentSchema, type AppointmentFormValues } from '../../validation/schemas';

interface Props {
  open: boolean;
  appointment: Appointment | null; // null = schedule a new appointment, otherwise reschedule/edit
  onClose: () => void;
}

function toFormValues(appointment: Appointment | null): Partial<AppointmentFormValues> {
  if (!appointment) {
    return { patientId: undefined, doctorId: undefined, appointmentDate: '', appointmentTime: '', reason: '', notes: '' };
  }
  return {
    patientId: appointment.patientId,
    doctorId: appointment.doctorId,
    appointmentDate: appointment.appointmentDate,
    appointmentTime: toTimeInput(appointment.appointmentTime),
    reason: appointment.reason,
    notes: appointment.notes ?? '',
  };
}

export default function AppointmentFormDialog({ open, appointment, onClose }: Props) {
  const dispatch = useAppDispatch();
  const { saveStatus, saveError, fieldErrors } = useAppSelector((state) => state.appointments);
  const saving = saveStatus === 'saving';

  const { control, handleSubmit, reset, setError } = useForm<AppointmentFormValues>({
    resolver: yupResolver(appointmentSchema),
    defaultValues: toFormValues(appointment),
    mode: 'onTouched',
  });

  useEffect(() => {
    if (open) reset(toFormValues(appointment));
  }, [open, appointment, reset]);

  useEffect(() => {
    if (fieldErrors) {
      Object.entries(fieldErrors).forEach(([field, message]) => setError(field as Path<AppointmentFormValues>, { type: 'server', message }));
    }
  }, [fieldErrors, setError]);

  useEffect(() => {
    if (open && saveStatus === 'succeeded') onClose();
  }, [open, saveStatus, onClose]);

  const onSubmit = (values: AppointmentFormValues) => {
    dispatch(
      saveAppointmentRequest({
        id: appointment?.id,
        data: {
          patientId: values.patientId,
          doctorId: values.doctorId,
          appointmentDate: values.appointmentDate,
          appointmentTime: values.appointmentTime,
          reason: values.reason.trim(),
          notes: values.notes.trim() ? values.notes.trim() : null,
        },
      }),
    );
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm" scroll="paper">
      <DialogTitle>{appointment ? 'Reschedule / edit appointment' : 'Schedule appointment'}</DialogTitle>
      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogContent dividers>
          {saveError && (
            <Alert severity="error" sx={{ mb: 2 }} role="alert">
              {fieldErrors ? 'Please correct the highlighted fields.' : saveError}
            </Alert>
          )}
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' } }}>
            <Box sx={{ gridColumn: { sm: '1 / -1' } }}>
              <Controller
                name="patientId"
                control={control}
                render={({ field, fieldState }) => (
                  <PatientAutocomplete
                    value={field.value}
                    onChange={(id) => field.onChange(id)}
                    initialOption={appointment ? { id: appointment.patientId, label: `${appointment.patientName} (${appointment.patientCode})` } : null}
                    error={!!fieldState.error}
                    helperText={fieldState.error?.message}
                    required
                  />
                )}
              />
            </Box>
            <Box sx={{ gridColumn: { sm: '1 / -1' } }}>
              <Controller
                name="doctorId"
                control={control}
                render={({ field, fieldState }) => (
                  <DoctorAutocomplete
                    value={field.value}
                    onChange={(id) => field.onChange(id)}
                    initialOption={appointment ? { id: appointment.doctorId, label: `${appointment.doctorName} - ${appointment.specialization}` } : null}
                    error={!!fieldState.error}
                    helperText={fieldState.error?.message}
                    required
                  />
                )}
              />
            </Box>
            <ControlledTextField<AppointmentFormValues> name="appointmentDate" control={control} label="Date" type="date" required slotProps={{ htmlInput: { min: todayISO() } }} />
            <ControlledTextField<AppointmentFormValues> name="appointmentTime" control={control} label="Time" type="time" required helperText="Each appointment lasts 30 minutes" />
            <Box sx={{ gridColumn: { sm: '1 / -1' } }}>
              <ControlledTextField<AppointmentFormValues> name="reason" control={control} label="Reason for visit" required />
            </Box>
            <Box sx={{ gridColumn: { sm: '1 / -1' } }}>
              <ControlledTextField<AppointmentFormValues> name="notes" control={control} label="Notes" multiline minRows={2} />
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Saving...' : appointment ? 'Save changes' : 'Schedule'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
