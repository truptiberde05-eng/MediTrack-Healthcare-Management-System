import { yupResolver } from '@hookform/resolvers/yup';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material';
import { useEffect } from 'react';
import { useForm, useWatch, type Path } from 'react-hook-form';
import { ControlledSelect, ControlledTextField } from '../../components/common/FormFields';
import { updatePaymentStatusRequest } from '../../features/billing/billingSlice';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import type { Invoice, PaymentMethod, PaymentStatus } from '../../types';
import { formatCurrency, humanize } from '../../utils/format';
import { PAYMENT_METHODS, PAYMENT_STATUSES, paymentStatusSchema, type PaymentStatusFormValues } from '../../validation/schemas';

interface Props {
  open: boolean;
  invoice: Invoice | null;
  onClose: () => void;
}

function toValues(invoice: Invoice | null): PaymentStatusFormValues {
  return {
    paymentStatus: invoice?.paymentStatus ?? 'PENDING',
    paymentMethod: invoice?.paymentMethod ?? '',
    amountPaid: invoice?.paymentStatus === 'PARTIALLY_PAID' ? invoice.amountPaid : undefined,
  };
}

export default function PaymentStatusDialog({ open, invoice, onClose }: Props) {
  const dispatch = useAppDispatch();
  const { paymentStatus: saveStatus, paymentError, paymentFieldErrors } = useAppSelector((state) => state.billing);
  const saving = saveStatus === 'saving';

  const { control, handleSubmit, reset, setError } = useForm<PaymentStatusFormValues>({
    resolver: yupResolver(paymentStatusSchema),
    defaultValues: toValues(invoice),
    mode: 'onTouched',
  });
  const status = useWatch({ control, name: 'paymentStatus' });

  useEffect(() => {
    if (open) reset(toValues(invoice));
  }, [open, invoice, reset]);

  useEffect(() => {
    if (paymentFieldErrors) {
      Object.entries(paymentFieldErrors).forEach(([field, message]) => setError(field as Path<PaymentStatusFormValues>, { type: 'server', message }));
    }
  }, [paymentFieldErrors, setError]);

  useEffect(() => {
    if (open && saveStatus === 'succeeded') onClose();
  }, [open, saveStatus, onClose]);

  if (!invoice) return null;

  const onSubmit = (values: PaymentStatusFormValues) => {
    dispatch(
      updatePaymentStatusRequest({
        id: invoice.id,
        data: {
          paymentStatus: values.paymentStatus as PaymentStatus,
          paymentMethod: (values.paymentMethod || null) as PaymentMethod | null,
          amountPaid: values.paymentStatus === 'PARTIALLY_PAID' ? (values.amountPaid ?? null) : null,
        },
      }),
    );
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="xs">
      <DialogTitle>Update payment - {invoice.invoiceNumber}</DialogTitle>
      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogContent dividers>
          {paymentError && (
            <Alert severity="error" sx={{ mb: 2 }} role="alert">
              {paymentError}
            </Alert>
          )}
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Total {formatCurrency(invoice.totalAmount)} - paid so far {formatCurrency(invoice.amountPaid)}
          </Typography>
          <Box sx={{ display: 'grid', gap: 2 }}>
            <ControlledSelect<PaymentStatusFormValues> name="paymentStatus" control={control} label="Payment status" options={PAYMENT_STATUSES.map((s) => ({ value: s, label: humanize(s) }))} />
            <ControlledSelect<PaymentStatusFormValues>
              name="paymentMethod"
              control={control}
              label="Payment method"
              allowEmpty
              required={status === 'PAID' || status === 'PARTIALLY_PAID'}
              options={PAYMENT_METHODS.map((m) => ({ value: m, label: humanize(m) }))}
            />
            {status === 'PARTIALLY_PAID' && (
              <ControlledTextField<PaymentStatusFormValues> name="amountPaid" control={control} label="Amount paid so far" type="number" required slotProps={{ htmlInput: { min: 0, step: '0.01' } }} />
            )}
            {status === 'PAID' && <Alert severity="info">The full total will be recorded as paid.</Alert>}
            {status === 'CANCELLED' && <Alert severity="warning">A cancelled invoice cannot be changed again.</Alert>}
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Saving...' : 'Update payment'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
