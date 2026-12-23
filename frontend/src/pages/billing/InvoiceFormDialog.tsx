import { yupResolver } from '@hookform/resolvers/yup';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, IconButton, MenuItem, TextField, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { Controller, useFieldArray, useForm, useWatch, type Path } from 'react-hook-form';
import { PatientAutocomplete } from '../../components/common/EntityAutocomplete';
import { ControlledSelect, ControlledTextField } from '../../components/common/FormFields';
import { saveInvoiceRequest } from '../../features/billing/billingSlice';
import { appointmentService } from '../../services/appointmentService';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import type { Appointment, PaymentMethod, PaymentStatus } from '../../types';
import { formatCurrency, formatDate, formatTime, humanize, todayISO } from '../../utils/format';
import { PAYMENT_METHODS, invoiceSchema, type InvoiceFormValues } from '../../validation/schemas';

interface Props {
  open: boolean;
  onClose: () => void;
}

const DEFAULTS: Partial<InvoiceFormValues> = {
  patientId: undefined,
  appointmentId: undefined,
  consultationFee: 0,
  treatmentCharges: 0,
  additionalCharges: 0,
  invoiceDate: todayISO(),
  items: [],
  paymentStatus: 'PENDING',
  paymentMethod: '',
  amountPaid: undefined,
};

const num = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

/** Create an invoice. The server recalculates the total; the number shown here is a preview. */
export default function InvoiceFormDialog({ open, onClose }: Props) {
  const dispatch = useAppDispatch();
  const { saveStatus, saveError, fieldErrors } = useAppSelector((state) => state.billing);
  const saving = saveStatus === 'saving';
  const [appointments, setAppointments] = useState<Appointment[]>([]);

  const { control, handleSubmit, reset, setError, setValue } = useForm<InvoiceFormValues>({
    resolver: yupResolver(invoiceSchema),
    defaultValues: DEFAULTS,
    mode: 'onTouched',
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'items' });
  const watched = useWatch({ control });
  const patientId = watched.patientId;
  const paymentStatus = watched.paymentStatus;

  useEffect(() => {
    if (open) reset({ ...DEFAULTS, invoiceDate: todayISO() });
  }, [open, reset]);

  // Offer the chosen patient's appointments so the invoice can be linked to one visit.
  useEffect(() => {
    setValue('appointmentId', undefined);
    if (!patientId) {
      setAppointments([]);
      return;
    }
    let cancelled = false;
    appointmentService
      .list({ page: 0, size: 50, sort: ['appointmentDate,desc'], patientId })
      .then((page) => !cancelled && setAppointments(page.content))
      .catch(() => !cancelled && setAppointments([]));
    return () => {
      cancelled = true;
    };
  }, [patientId, setValue]);

  useEffect(() => {
    if (fieldErrors) {
      Object.entries(fieldErrors).forEach(([field, message]) => setError(field as Path<InvoiceFormValues>, { type: 'server', message }));
    }
  }, [fieldErrors, setError]);

  useEffect(() => {
    if (open && saveStatus === 'succeeded') onClose();
  }, [open, saveStatus, onClose]);

  const itemsTotal = (watched.items ?? []).reduce((sum, item) => sum + num(item?.quantity) * num(item?.unitPrice), 0);
  const total = num(watched.consultationFee) + num(watched.treatmentCharges) + num(watched.additionalCharges) + itemsTotal;

  const onSubmit = (values: InvoiceFormValues) => {
    dispatch(
      saveInvoiceRequest({
        data: {
          patientId: values.patientId,
          appointmentId: values.appointmentId ?? null,
          consultationFee: values.consultationFee,
          treatmentCharges: values.treatmentCharges,
          additionalCharges: values.additionalCharges,
          paymentMethod: (values.paymentMethod || null) as PaymentMethod | null,
          paymentStatus: values.paymentStatus as PaymentStatus,
          amountPaid: values.paymentStatus === 'PARTIALLY_PAID' ? (values.amountPaid ?? null) : null,
          invoiceDate: values.invoiceDate,
          items: (values.items ?? []).map((item) => ({ description: item.description.trim(), quantity: item.quantity, unitPrice: item.unitPrice })),
        },
      }),
    );
  };

  const needsMethod = paymentStatus === 'PAID' || paymentStatus === 'PARTIALLY_PAID';

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="md" scroll="paper">
      <DialogTitle>Create invoice</DialogTitle>
      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogContent dividers>
          {saveError && (
            <Alert severity="error" sx={{ mb: 2 }} role="alert">
              {fieldErrors ? 'Please correct the highlighted fields.' : saveError}
            </Alert>
          )}
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' } }}>
            <Controller
              name="patientId"
              control={control}
              render={({ field, fieldState }) => (
                <PatientAutocomplete value={field.value} onChange={(id) => field.onChange(id)} error={!!fieldState.error} helperText={fieldState.error?.message} required />
              )}
            />
            <Controller
              name="appointmentId"
              control={control}
              render={({ field }) => (
                <TextField
                  select
                  label="Linked appointment (optional)"
                  value={field.value ?? ''}
                  onChange={(e) => field.onChange(e.target.value === '' ? undefined : Number(e.target.value))}
                  disabled={!patientId}
                  helperText={!patientId ? 'Choose a patient first' : 'A doctor can only see invoices linked to their own appointments'}
                  fullWidth
                >
                  <MenuItem value="">
                    <em>None</em>
                  </MenuItem>
                  {appointments.map((a) => (
                    <MenuItem key={a.id} value={a.id}>
                      {`${formatDate(a.appointmentDate)} ${formatTime(a.appointmentTime)} - ${a.doctorName}`}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
            <ControlledTextField<InvoiceFormValues> name="consultationFee" control={control} label="Consultation fee" type="number" required slotProps={{ htmlInput: { min: 0, step: '0.01' } }} />
            <ControlledTextField<InvoiceFormValues> name="treatmentCharges" control={control} label="Treatment charges" type="number" required slotProps={{ htmlInput: { min: 0, step: '0.01' } }} />
            <ControlledTextField<InvoiceFormValues> name="additionalCharges" control={control} label="Additional charges" type="number" required slotProps={{ htmlInput: { min: 0, step: '0.01' } }} />
            <ControlledTextField<InvoiceFormValues> name="invoiceDate" control={control} label="Invoice date" type="date" required />
          </Box>

          <Divider sx={{ my: 3 }} />
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
            <Typography variant="subtitle1">Line items (optional)</Typography>
            <Button size="small" startIcon={<AddIcon />} onClick={() => append({ description: '', quantity: 1, unitPrice: 0 })}>
              Add item
            </Button>
          </Box>
          {fields.length === 0 && (
            <Typography variant="body2" color="text.secondary">
              Add lab tests, procedures or medicines as separate lines. Their total is added to the amounts above.
            </Typography>
          )}
          <Box sx={{ display: 'grid', gap: 1.5 }}>
            {fields.map((field, index) => (
              <Box key={field.id} sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr 1fr auto', sm: '3fr 1fr 1.5fr auto' }, alignItems: 'start' }}>
                <Box sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}>
                  <ControlledTextField<InvoiceFormValues> name={`items.${index}.description`} control={control} label="Description" size="small" />
                </Box>
                <ControlledTextField<InvoiceFormValues> name={`items.${index}.quantity`} control={control} label="Qty" type="number" size="small" slotProps={{ htmlInput: { min: 1 } }} />
                <ControlledTextField<InvoiceFormValues> name={`items.${index}.unitPrice`} control={control} label="Unit price" type="number" size="small" slotProps={{ htmlInput: { min: 0, step: '0.01' } }} />
                <IconButton aria-label={`Remove item ${index + 1}`} color="error" onClick={() => remove(index)}>
                  <DeleteOutlineIcon />
                </IconButton>
              </Box>
            ))}
          </Box>

          <Divider sx={{ my: 3 }} />
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' } }}>
            <ControlledSelect<InvoiceFormValues>
              name="paymentStatus"
              control={control}
              label="Payment status"
              options={(['PENDING', 'PAID', 'PARTIALLY_PAID'] as const).map((s) => ({ value: s, label: humanize(s) }))}
            />
            <ControlledSelect<InvoiceFormValues>
              name="paymentMethod"
              control={control}
              label="Payment method"
              allowEmpty
              required={needsMethod}
              options={PAYMENT_METHODS.map((m) => ({ value: m, label: humanize(m) }))}
            />
            {paymentStatus === 'PARTIALLY_PAID' && (
              <ControlledTextField<InvoiceFormValues> name="amountPaid" control={control} label="Amount paid so far" type="number" required slotProps={{ htmlInput: { min: 0, step: '0.01' } }} />
            )}
          </Box>
          <Box sx={{ mt: 3, p: 2, borderRadius: 2, bgcolor: 'action.hover', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography color="text.secondary">Invoice total</Typography>
            <Typography variant="h6" data-testid="invoice-total">
              {formatCurrency(total)}
            </Typography>
          </Box>
          <Typography variant="caption" color="text.secondary">
            No real payment is processed. This only records what was paid.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Saving...' : 'Create invoice'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
