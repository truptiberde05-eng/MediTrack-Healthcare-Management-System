import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import StatusChip from '../../components/common/StatusChip';
import type { Invoice } from '../../types';
import { formatCurrency, formatDate, humanize } from '../../utils/format';

interface Props {
  invoice: Invoice | null;
  onClose: () => void;
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5 }}>
      <Typography color={bold ? 'text.primary' : 'text.secondary'} sx={{ fontWeight: bold ? 700 : 400 }}>{label}</Typography>
      <Typography sx={{ fontWeight: bold ? 700 : 400 }}>{value}</Typography>
    </Box>
  );
}

export default function InvoiceDetailDialog({ invoice, onClose }: Props) {
  return (
    <Dialog open={!!invoice} onClose={onClose} fullWidth maxWidth="sm" scroll="paper">
      {invoice && (
        <>
          <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {invoice.invoiceNumber}
            <StatusChip status={invoice.paymentStatus} />
          </DialogTitle>
          <DialogContent dividers>
            <Typography variant="subtitle1">{invoice.patientName}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {invoice.patientCode} - Invoice date {formatDate(invoice.invoiceDate)}
              {invoice.appointmentId ? ` - Appointment #${invoice.appointmentId}` : ''}
            </Typography>
            <Row label="Consultation fee" value={formatCurrency(invoice.consultationFee)} />
            <Row label="Treatment charges" value={formatCurrency(invoice.treatmentCharges)} />
            <Row label="Additional charges" value={formatCurrency(invoice.additionalCharges)} />
            {invoice.items.length > 0 && (
              <Box sx={{ my: 1.5 }}>
                <Table size="small" aria-label="Invoice items">
                  <TableHead>
                    <TableRow>
                      <TableCell>Item</TableCell>
                      <TableCell align="right">Qty</TableCell>
                      <TableCell align="right">Unit price</TableCell>
                      <TableCell align="right">Amount</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {invoice.items.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>{item.description}</TableCell>
                        <TableCell align="right">{item.quantity}</TableCell>
                        <TableCell align="right">{formatCurrency(item.unitPrice)}</TableCell>
                        <TableCell align="right">{formatCurrency(item.lineTotal)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
            )}
            <Divider sx={{ my: 1.5 }} />
            <Row label="Total" value={formatCurrency(invoice.totalAmount)} bold />
            <Row label="Amount paid" value={formatCurrency(invoice.amountPaid)} />
            <Row label="Balance due" value={formatCurrency(invoice.balanceDue)} bold />
            <Row label="Payment method" value={invoice.paymentMethod ? humanize(invoice.paymentMethod) : '-'} />
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={onClose}>Close</Button>
          </DialogActions>
        </>
      )}
    </Dialog>
  );
}
