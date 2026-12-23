import { call, put, select, takeEvery, takeLatest } from 'redux-saga/effects';
import { getErrorMessage, getFieldErrors } from '../../services/apiClient';
import { patientService } from '../../services/patientService';
import type { RootState } from '../../store';
import type { Patient, PatientQuery, PageResponse, PatientHistory } from '../../types';
import { showNotification } from '../ui/uiSlice';
import {
  fetchPatientsFailure,
  fetchPatientsRequest,
  fetchPatientsSuccess,
  fetchPatientFailure,
  fetchPatientRequest,
  fetchPatientSuccess,
  savePatientFailure,
  savePatientRequest,
  savePatientSuccess,
  deletePatientFailure,
  deletePatientRequest,
  deletePatientSuccess,
  fetchPatientHistoryFailure,
  fetchPatientHistoryRequest,
  fetchPatientHistorySuccess,
} from './patientsSlice';

const selectQuery = (state: RootState): PatientQuery => state.patients.query;

export function* fetchPatientsWorker(action: ReturnType<typeof fetchPatientsRequest>) {
  try {
    const page: PageResponse<Patient> = yield call(patientService.list, action.payload);
    yield put(fetchPatientsSuccess(page));
  } catch (error) {
    yield put(fetchPatientsFailure(getErrorMessage(error)));
  }
}

export function* fetchPatientWorker(action: ReturnType<typeof fetchPatientRequest>) {
  try {
    const item: Patient = yield call(patientService.get, action.payload);
    yield put(fetchPatientSuccess(item));
  } catch (error) {
    yield put(fetchPatientFailure(getErrorMessage(error)));
  }
}

export function* savePatientWorker(action: ReturnType<typeof savePatientRequest>) {
  const { id, data } = action.payload;
  try {
    let saved: Patient;
    if (id !== undefined) {
      saved = yield call(patientService.update, id, data);
    } else {
      saved = yield call(patientService.create, data);
    }
    yield put(savePatientSuccess(saved));
    yield put(showNotification({ message: id !== undefined ? 'Patient updated successfully' : 'Patient registered successfully', severity: 'success' }));
    const query: PatientQuery = yield select(selectQuery);
    yield put(fetchPatientsRequest(query));
  } catch (error) {
    yield put(savePatientFailure({ message: getErrorMessage(error), fieldErrors: getFieldErrors(error) }));
  }
}

export function* deletePatientWorker(action: ReturnType<typeof deletePatientRequest>) {
  try {
    yield call(patientService.remove, action.payload);
    yield put(deletePatientSuccess());
    yield put(showNotification({ message: 'Patient deleted successfully', severity: 'success' }));
    const query: PatientQuery = yield select(selectQuery);
    const shown: number = yield select((state: RootState) => state.patients.list.items.length);
    // If the last row of a page was deleted, go back one page.
    const page = shown <= 1 && query.page > 0 ? query.page - 1 : query.page;
    yield put(fetchPatientsRequest({ ...query, page }));
  } catch (error) {
    yield put(deletePatientFailure());
    yield put(showNotification({ message: getErrorMessage(error), severity: 'error' }));
  }
}

export function* fetchPatientHistoryWorker(action: ReturnType<typeof fetchPatientHistoryRequest>) {
  try {
    const history: PatientHistory = yield call(patientService.history, action.payload);
    yield put(fetchPatientHistorySuccess(history));
  } catch (error) {
    yield put(fetchPatientHistoryFailure(getErrorMessage(error)));
  }
}

export default function* patientsSaga() {
  yield takeLatest(fetchPatientsRequest.type, fetchPatientsWorker);
  yield takeLatest(fetchPatientRequest.type, fetchPatientWorker);
  yield takeEvery(savePatientRequest.type, savePatientWorker);
  yield takeEvery(deletePatientRequest.type, deletePatientWorker);
  yield takeLatest(fetchPatientHistoryRequest.type, fetchPatientHistoryWorker);
}
