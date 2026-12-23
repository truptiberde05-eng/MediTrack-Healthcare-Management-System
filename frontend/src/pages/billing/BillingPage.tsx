import AddIcon from '@mui/icons-material/Add';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { Box, Button, IconButton, MenuItem, TextField, Tooltip, Typography } from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import DataTable, { type Column } from '../../components/common/DataTable';
import PageHeader from '../../components/common/PageHeader';
import SearchField from '../../components/common/SearchField';
import StatusChip from '../../components/common/StatusChip';
import { fetchInvoicesRequest, resetInvoiceSave, resetPaymentSave } from '../../features/billing/billingSlice';
import { hasPermission } from '../../routes/permissions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import type { Invoice, InvoiceQuery } from '../../types';
import { formatCurrency, formatDate, humanize } from '../../utils/format';
import { PAYMENT_STATUSES } from '../../validation/schemas';
import InvoiceDetailDialog from './InvoiceDetailDialog';
import InvoiceFormDialog from './InvoiceFormDialog';
import PaymentStatusDialog from './PaymentStatusDialog';

export default function BillingPage() {
  const dispatch = useAppDispatch();
  const role = useAppSelector((state) => state.auth.user?.role);
  const { list, query } = useAppSelector((state) => state.billing);
  const [createOpen, setCreateOpen] = useState(false);
  const [viewing, setViewing] = useState<Invoice | null>(null);
  const [paying, setPaying] = useState<Invoice | null>(null);
  const canManage = hasPermission(role, 'billing.manage');
  const isDoctor = role === 'DOCTOR';

  const load = useCallback((changes: Partial<InvoiceQuery> = {}) => dispatch(fetchInvoicesRequest({ ...query, ...changes })), [dispatch, query]);

  useEffect(() => {
    dispatch(fetchInvoicesRequest(query));
  }, []);

  const closeCreate = useCallback(() => setCreateOpen(false), []);
  const closePaying = useCallback(() => setPaying(null), []);

  const columns: Column<Invoice>[] = [
    { id: 'no', label: 'Invoice', sortField: 'id', render: (i) => <Typography variant="body2" sx={{ fontWeight: 600 }}>{i.invoiceNumber}</Typography> },
    {
      id: 'patient',
      label: 'Patient',
      render: (i) => (
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{i.patientName}</Typography>
          <Typography variant="caption" color="text.secondary">{i.patientCode}</Typography>
        </Box>
      ),
    },
    { id: 'date', label: 'Date', sortField: 'invoiceDate', hideOnMobile: true, render: (i) => formatDate(i.invoiceDate) },
    { id: 'total', label: 'Total', sortField: 'totalAmount', align: 'right', render: (i) => formatCurrency(i.totalAmount) },
    { id: 'balance', label: 'Balance', align: 'right', hideOnMobile: true, render: (i) => formatCurrency(i.balanceDue) },
    { id: 'status', label: 'Status', sortField: 'paymentStatus', render: (i) => <StatusChip status={i.paymentStatus} /> },
    {
      id: 'actions',
      label: 'Actions',
      align: 'right',
      render: (i) => (
        <Box sx={{ whiteSpace: 'nowrap' }}>
          <Tooltip title="View invoice">
            <IconButton aria-label={`View invoice ${i.invoiceNumber}`} size="small" onClick={() => setViewing(i)}>
              <VisibilityOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          {canManage && i.paymentStatus !== 'CANCELLED' && (
            <Tooltip title="Update payment status">
              <IconButton
                aria-label={`Update payment of invoice ${i.invoiceNumber}`}
                size="small"
                onClick={() => {
                  dispatch(resetPaymentSave());
                  setPaying(i);
                }}
              >
                <PaymentsOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      ),
    },
  ];

  const hasFilters = !!(query.q || query.status || query.from || query.to);
  const openCreate = () => {
    dispatch(resetInvoiceSave());
    setCreateOpen(true);
  };

  return (
    <>
      <PageHeader
        title="Billing & Invoices"
        subtitle={isDoctor ? 'Invoices linked to your own appointments (view only).' : 'Create invoices and track payments.'}
        actions={canManage && <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>Create invoice</Button>}
      />
      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 2, alignItems: 'center' }}>
        <SearchField value={query.q ?? ''} onSearch={(q) => load({ q, page: 0 })} placeholder="Patient name or invoice number" label="Search invoices" />
        <TextField select size="small" label="Payment status" value={query.status ?? ''} onChange={(e) => load({ status: e.target.value as InvoiceQuery['status'], page: 0 })} sx={{ minWidth: 170 }}>
          <MenuItem value="">All</MenuItem>
          {PAYMENT_STATUSES.map((s) => <MenuItem key={s} value={s}>{humanize(s)}</MenuItem>)}
        </TextField>
        <TextField size="small" type="date" label="From" value={query.from ?? ''} onChange={(e) => load({ from: e.target.value, page: 0 })} slotProps={{ inputLabel: { shrink: true } }} sx={{ minWidth: 150 }} />
        <TextField size="small" type="date" label="To" value={query.to ?? ''} onChange={(e) => load({ to: e.target.value, page: 0 })} slotProps={{ inputLabel: { shrink: true } }} sx={{ minWidth: 150 }} />
        {hasFilters && <Button onClick={() => load({ q: '', status: '', from: '', to: '', page: 0 })}>Clear filters</Button>}
      </Box>
      <DataTable<Invoice>
        ariaLabel="Invoices"
        columns={columns}
        rows={list.items}
        getRowId={(i) => i.id}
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
        onRowClick={(i) => setViewing(i)}
        emptyTitle={hasFilters ? 'No invoices match your filters' : 'No invoices yet'}
        emptyDescription={hasFilters ? 'Try different filters or clear them.' : canManage ? 'Create the first invoice to start tracking payments.' : undefined}
        emptyAction={canManage && !hasFilters ? <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>Create invoice</Button> : undefined}
      />
      {createOpen && <InvoiceFormDialog open={createOpen} onClose={closeCreate} />}
      <PaymentStatusDialog open={!!paying} invoice={paying} onClose={closePaying} />
      <InvoiceDetailDialog invoice={viewing} onClose={() => setViewing(null)} />
    </>
  );
}
