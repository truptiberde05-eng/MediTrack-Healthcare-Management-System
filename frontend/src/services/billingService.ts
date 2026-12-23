import { api, cleanParams } from './apiClient';
import type { Invoice, InvoiceQuery, InvoiceRequest, PageResponse, PaymentStatusRequest } from '../types';

export const billingService = {
  list: (query: InvoiceQuery) =>
    api.get<PageResponse<Invoice>>('/invoices', { params: cleanParams(query) }).then((r) => r.data),
  get: (id: number) => api.get<Invoice>(`/invoices/${id}`).then((r) => r.data),
  create: (body: InvoiceRequest) => api.post<Invoice>('/invoices', body).then((r) => r.data),
  updatePaymentStatus: (id: number, body: PaymentStatusRequest) =>
    api.patch<Invoice>(`/invoices/${id}/payment-status`, body).then((r) => r.data),
};
