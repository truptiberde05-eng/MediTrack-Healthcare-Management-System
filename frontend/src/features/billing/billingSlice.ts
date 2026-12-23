import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Invoice, InvoiceQuery, InvoiceRequest, PageResponse, PaymentStatusRequest } from '../../types';
import { emptyList, type ListState, type SaveFailure, type SaveStatus } from '../common';

export interface InvoicesState {
  list: ListState<Invoice>;
  query: InvoiceQuery;
  selected: Invoice | null;
  detailLoading: boolean;
  detailError: string | null;
  saveStatus: SaveStatus;
  saveError: string | null;
  fieldErrors: Record<string, string> | null;
  paymentStatus: SaveStatus;
  paymentError: string | null;
  paymentFieldErrors: Record<string, string> | null;
}

export const initialInvoicesQuery: InvoiceQuery = { page: 0, size: 10, sort: 'invoiceDate,desc', q: '', status: '', patientId: '' };

const initialState: InvoicesState = {
  list: emptyList<Invoice>(),
  query: initialInvoicesQuery,
  selected: null,
  detailLoading: false,
  detailError: null,
  saveStatus: 'idle',
  saveError: null,
  fieldErrors: null,
  paymentStatus: 'idle',
  paymentError: null,
  paymentFieldErrors: null,
};

const billingSlice = createSlice({
  name: 'billing',
  initialState,
  reducers: {
    // ---- list (search / filter / sort / pagination)
    fetchInvoicesRequest(state, action: PayloadAction<InvoiceQuery>) {
      state.list.loading = true;
      state.list.error = null;
      state.query = action.payload;
    },
    fetchInvoicesSuccess(state, action: PayloadAction<PageResponse<Invoice>>) {
      state.list = {
        items: action.payload.content,
        page: action.payload.page,
        size: action.payload.size,
        totalElements: action.payload.totalElements,
        totalPages: action.payload.totalPages,
        loading: false,
        error: null,
        loaded: true,
      };
    },
    fetchInvoicesFailure(state, action: PayloadAction<string>) {
      state.list.loading = false;
      state.list.error = action.payload;
      state.list.loaded = true;
    },
    // ---- one record
    fetchInvoiceRequest(state, _action: PayloadAction<number>) {
      state.detailLoading = true;
      state.detailError = null;
      state.selected = null;
    },
    fetchInvoiceSuccess(state, action: PayloadAction<Invoice>) {
      state.detailLoading = false;
      state.selected = action.payload;
    },
    fetchInvoiceFailure(state, action: PayloadAction<string>) {
      state.detailLoading = false;
      state.detailError = action.payload;
    },
    clearInvoiceSelected(state) {
      state.selected = null;
      state.detailError = null;
    },
    // ---- create / update
    saveInvoiceRequest(state, _action: PayloadAction<{ id?: number; data: InvoiceRequest }>) {
      state.saveStatus = 'saving';
      state.saveError = null;
      state.fieldErrors = null;
    },
    saveInvoiceSuccess(state, action: PayloadAction<Invoice>) {
      state.saveStatus = 'succeeded';
      if (state.selected && state.selected.id === action.payload.id) {
        state.selected = action.payload;
      }
    },
    saveInvoiceFailure(state, action: PayloadAction<SaveFailure>) {
      state.saveStatus = 'failed';
      state.saveError = action.payload.message;
      state.fieldErrors = action.payload.fieldErrors;
    },
    resetInvoiceSave(state) {
      state.saveStatus = 'idle';
      state.saveError = null;
      state.fieldErrors = null;
    },
    // ---- payment status update (paid / partially paid / cancelled)
    updatePaymentStatusRequest(state, _action: PayloadAction<{ id: number; data: PaymentStatusRequest }>) {
      state.paymentStatus = 'saving';
      state.paymentError = null;
      state.paymentFieldErrors = null;
    },
    updatePaymentStatusSuccess(state, action: PayloadAction<Invoice>) {
      state.paymentStatus = 'succeeded';
      if (state.selected && state.selected.id === action.payload.id) {
        state.selected = action.payload;
      }
    },
    updatePaymentStatusFailure(state, action: PayloadAction<SaveFailure>) {
      state.paymentStatus = 'failed';
      state.paymentError = action.payload.message;
      state.paymentFieldErrors = action.payload.fieldErrors;
    },
    resetPaymentSave(state) {
      state.paymentStatus = 'idle';
      state.paymentError = null;
      state.paymentFieldErrors = null;
    },
  },
});

export const {
  fetchInvoicesRequest,
  fetchInvoicesSuccess,
  fetchInvoicesFailure,
  fetchInvoiceRequest,
  fetchInvoiceSuccess,
  fetchInvoiceFailure,
  clearInvoiceSelected,
  saveInvoiceRequest,
  saveInvoiceSuccess,
  saveInvoiceFailure,
  resetInvoiceSave,
  updatePaymentStatusRequest,
  updatePaymentStatusSuccess,
  updatePaymentStatusFailure,
  resetPaymentSave,
} = billingSlice.actions;
export default billingSlice.reducer;
