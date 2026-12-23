import { call, put, select, takeEvery, takeLatest } from 'redux-saga/effects';
import { getErrorMessage, getFieldErrors } from '../../services/apiClient';
import { appointmentService } from '../../services/appointmentService';
import type { RootState } from '../../store';
import type { Appointment, AppointmentQuery, PageResponse } from '../../types';
import { showNotification } from '../ui/uiSlice';
import {
  fetchAppointmentsFailure,
  fetchAppointmentsRequest,
  fetchAppointmentsSuccess,
  fetchAppointmentFailure,
  fetchAppointmentRequest,
  fetchAppointmentSuccess,
  saveAppointmentFailure,
  saveAppointmentRequest,
  saveAppointmentSuccess,
  deleteAppointmentFailure,
  deleteAppointmentRequest,
  deleteAppointmentSuccess,
  updateAppointmentStatusFailure,
  updateAppointmentStatusRequest,
  updateAppointmentStatusSuccess,
} from './appointmentsSlice';
import { humanize } from '../../utils/format';

const selectQuery = (state: RootState): AppointmentQuery => state.appointments.query;

export function* fetchAppointmentsWorker(action: ReturnType<typeof fetchAppointmentsRequest>) {
  try {
    const page: PageResponse<Appointment> = yield call(appointmentService.list, action.payload);
    yield put(fetchAppointmentsSuccess(page));
  } catch (error) {
    yield put(fetchAppointmentsFailure(getErrorMessage(error)));
  }
}

export function* fetchAppointmentWorker(action: ReturnType<typeof fetchAppointmentRequest>) {
  try {
    const item: Appointment = yield call(appointmentService.get, action.payload);
    yield put(fetchAppointmentSuccess(item));
  } catch (error) {
    yield put(fetchAppointmentFailure(getErrorMessage(error)));
  }
}

export function* saveAppointmentWorker(action: ReturnType<typeof saveAppointmentRequest>) {
  const { id, data } = action.payload;
  try {
    let saved: Appointment;
    if (id !== undefined) {
      saved = yield call(appointmentService.update, id, data);
    } else {
      saved = yield call(appointmentService.create, data);
    }
    yield put(saveAppointmentSuccess(saved));
    yield put(showNotification({ message: id !== undefined ? 'Appointment updated successfully' : 'Appointment scheduled successfully', severity: 'success' }));
    const query: AppointmentQuery = yield select(selectQuery);
    yield put(fetchAppointmentsRequest(query));
  } catch (error) {
    yield put(saveAppointmentFailure({ message: getErrorMessage(error), fieldErrors: getFieldErrors(error) }));
  }
}

export function* deleteAppointmentWorker(action: ReturnType<typeof deleteAppointmentRequest>) {
  try {
    yield call(appointmentService.remove, action.payload);
    yield put(deleteAppointmentSuccess());
    yield put(showNotification({ message: 'Appointment deleted successfully', severity: 'success' }));
    const query: AppointmentQuery = yield select(selectQuery);
    const shown: number = yield select((state: RootState) => state.appointments.list.items.length);
    // If the last row of a page was deleted, go back one page.
    const page = shown <= 1 && query.page > 0 ? query.page - 1 : query.page;
    yield put(fetchAppointmentsRequest({ ...query, page }));
  } catch (error) {
    yield put(deleteAppointmentFailure());
    yield put(showNotification({ message: getErrorMessage(error), severity: 'error' }));
  }
}

export function* updateAppointmentStatusWorker(action: ReturnType<typeof updateAppointmentStatusRequest>) {
  const { id, status } = action.payload;
  try {
    yield call(appointmentService.updateStatus, id, status);
    yield put(updateAppointmentStatusSuccess());
    yield put(showNotification({ message: `Appointment marked as ${humanize(status)}`, severity: 'success' }));
    const query: AppointmentQuery = yield select(selectQuery);
    yield put(fetchAppointmentsRequest(query));
  } catch (error) {
    yield put(updateAppointmentStatusFailure());
    yield put(showNotification({ message: getErrorMessage(error), severity: 'error' }));
  }
}

export default function* appointmentsSaga() {
  yield takeLatest(fetchAppointmentsRequest.type, fetchAppointmentsWorker);
  yield takeLatest(fetchAppointmentRequest.type, fetchAppointmentWorker);
  yield takeEvery(saveAppointmentRequest.type, saveAppointmentWorker);
  yield takeEvery(deleteAppointmentRequest.type, deleteAppointmentWorker);
  yield takeEvery(updateAppointmentStatusRequest.type, updateAppointmentStatusWorker);
}
