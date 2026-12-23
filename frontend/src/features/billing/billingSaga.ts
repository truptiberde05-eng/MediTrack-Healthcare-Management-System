import { call, put, select, takeEvery, takeLatest } from 'redux-saga/effects';
import { getErrorMessage, getFieldErrors } from '../../services/apiClient';
import { billingService } from '../../services/billingService';
import type { RootState } from '../../store';
import type { Invoice, InvoiceQuery, PageResponse } from '../../types';
import { showNotification } from '../ui/uiSlice';
import {
  fetchInvoicesFailure,
  fetchInvoicesRequest,
  fetchInvoicesSuccess,
  fetchInvoiceFailure,
  fetchInvoiceRequest,
  fetchInvoiceSuccess,
  saveInvoiceFailure,
  saveInvoiceRequest,
  saveInvoiceSuccess,
  updatePaymentStatusFailure,
  updatePaymentStatusRequest,
  updatePaymentStatusSuccess,
} from './billingSlice';

const selectQuery = (state: RootState): InvoiceQuery => state.billing.query;

export function* fetchInvoicesWorker(action: ReturnType<typeof fetchInvoicesRequest>) {
  try {
    const page: PageResponse<Invoice> = yield call(billingService.list, action.payload);
    yield put(fetchInvoicesSuccess(page));
  } catch (error) {
    yield put(fetchInvoicesFailure(getErrorMessage(error)));
  }
}

export function* fetchInvoiceWorker(action: ReturnType<typeof fetchInvoiceRequest>) {
  try {
    const item: Invoice = yield call(billingService.get, action.payload);
    yield put(fetchInvoiceSuccess(item));
  } catch (error) {
    yield put(fetchInvoiceFailure(getErrorMessage(error)));
  }
}

export function* saveInvoiceWorker(action: ReturnType<typeof saveInvoiceRequest>) {
  const { id, data } = action.payload;
  try {
    let saved: Invoice;
    saved = yield call(billingService.create, data);
    yield put(saveInvoiceSuccess(saved));
    yield put(showNotification({ message: id !== undefined ? 'Invoice updated successfully' : 'Invoice created successfully', severity: 'success' }));
    const query: InvoiceQuery = yield select(selectQuery);
    yield put(fetchInvoicesRequest(query));
  } catch (error) {
    yield put(saveInvoiceFailure({ message: getErrorMessage(error), fieldErrors: getFieldErrors(error) }));
  }
}

export function* updatePaymentStatusWorker(action: ReturnType<typeof updatePaymentStatusRequest>) {
  const { id, data } = action.payload;
  try {
    const invoice: Invoice = yield call(billingService.updatePaymentStatus, id, data);
    yield put(updatePaymentStatusSuccess(invoice));
    yield put(showNotification({ message: 'Payment status updated', severity: 'success' }));
    const query: InvoiceQuery = yield select(selectQuery);
    yield put(fetchInvoicesRequest(query));
  } catch (error) {
    yield put(updatePaymentStatusFailure({ message: getErrorMessage(error), fieldErrors: getFieldErrors(error) }));
  }
}

export default function* billingSaga() {
  yield takeLatest(fetchInvoicesRequest.type, fetchInvoicesWorker);
  yield takeLatest(fetchInvoiceRequest.type, fetchInvoiceWorker);
  yield takeEvery(saveInvoiceRequest.type, saveInvoiceWorker);
  yield takeEvery(updatePaymentStatusRequest.type, updatePaymentStatusWorker);
}
