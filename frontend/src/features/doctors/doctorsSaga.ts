import { call, put, select, takeEvery, takeLatest } from 'redux-saga/effects';
import { getErrorMessage, getFieldErrors } from '../../services/apiClient';
import { doctorService } from '../../services/doctorService';
import type { RootState } from '../../store';
import type { Doctor, DoctorQuery, PageResponse } from '../../types';
import { showNotification } from '../ui/uiSlice';
import {
  fetchDoctorsFailure,
  fetchDoctorsRequest,
  fetchDoctorsSuccess,
  fetchDoctorFailure,
  fetchDoctorRequest,
  fetchDoctorSuccess,
  saveDoctorFailure,
  saveDoctorRequest,
  saveDoctorSuccess,
  deleteDoctorFailure,
  deleteDoctorRequest,
  deleteDoctorSuccess,
} from './doctorsSlice';

const selectQuery = (state: RootState): DoctorQuery => state.doctors.query;

export function* fetchDoctorsWorker(action: ReturnType<typeof fetchDoctorsRequest>) {
  try {
    const page: PageResponse<Doctor> = yield call(doctorService.list, action.payload);
    yield put(fetchDoctorsSuccess(page));
  } catch (error) {
    yield put(fetchDoctorsFailure(getErrorMessage(error)));
  }
}

export function* fetchDoctorWorker(action: ReturnType<typeof fetchDoctorRequest>) {
  try {
    const item: Doctor = yield call(doctorService.get, action.payload);
    yield put(fetchDoctorSuccess(item));
  } catch (error) {
    yield put(fetchDoctorFailure(getErrorMessage(error)));
  }
}

export function* saveDoctorWorker(action: ReturnType<typeof saveDoctorRequest>) {
  const { id, data } = action.payload;
  try {
    let saved: Doctor;
    if (id !== undefined) {
      saved = yield call(doctorService.update, id, data);
    } else {
      saved = yield call(doctorService.create, data);
    }
    yield put(saveDoctorSuccess(saved));
    yield put(showNotification({ message: id !== undefined ? 'Doctor updated successfully' : 'Doctor added successfully', severity: 'success' }));
    const query: DoctorQuery = yield select(selectQuery);
    yield put(fetchDoctorsRequest(query));
  } catch (error) {
    yield put(saveDoctorFailure({ message: getErrorMessage(error), fieldErrors: getFieldErrors(error) }));
  }
}

export function* deleteDoctorWorker(action: ReturnType<typeof deleteDoctorRequest>) {
  try {
    yield call(doctorService.remove, action.payload);
    yield put(deleteDoctorSuccess());
    yield put(showNotification({ message: 'Doctor deleted successfully', severity: 'success' }));
    const query: DoctorQuery = yield select(selectQuery);
    const shown: number = yield select((state: RootState) => state.doctors.list.items.length);
    // If the last row of a page was deleted, go back one page.
    const page = shown <= 1 && query.page > 0 ? query.page - 1 : query.page;
    yield put(fetchDoctorsRequest({ ...query, page }));
  } catch (error) {
    yield put(deleteDoctorFailure());
    yield put(showNotification({ message: getErrorMessage(error), severity: 'error' }));
  }
}

export default function* doctorsSaga() {
  yield takeLatest(fetchDoctorsRequest.type, fetchDoctorsWorker);
  yield takeLatest(fetchDoctorRequest.type, fetchDoctorWorker);
  yield takeEvery(saveDoctorRequest.type, saveDoctorWorker);
  yield takeEvery(deleteDoctorRequest.type, deleteDoctorWorker);
}
