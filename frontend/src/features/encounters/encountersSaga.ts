import { call, put, select, takeEvery, takeLatest } from 'redux-saga/effects';
import { getErrorMessage, getFieldErrors } from '../../services/apiClient';
import { encounterService } from '../../services/encounterService';
import type { RootState } from '../../store';
import type { Encounter, EncounterQuery, PageResponse } from '../../types';
import { showNotification } from '../ui/uiSlice';
import {
  fetchEncountersFailure,
  fetchEncountersRequest,
  fetchEncountersSuccess,
  fetchEncounterFailure,
  fetchEncounterRequest,
  fetchEncounterSuccess,
  saveEncounterFailure,
  saveEncounterRequest,
  saveEncounterSuccess,
} from './encountersSlice';

const selectQuery = (state: RootState): EncounterQuery => state.encounters.query;

export function* fetchEncountersWorker(action: ReturnType<typeof fetchEncountersRequest>) {
  try {
    const page: PageResponse<Encounter> = yield call(encounterService.list, action.payload);
    yield put(fetchEncountersSuccess(page));
  } catch (error) {
    yield put(fetchEncountersFailure(getErrorMessage(error)));
  }
}

export function* fetchEncounterWorker(action: ReturnType<typeof fetchEncounterRequest>) {
  try {
    const item: Encounter = yield call(encounterService.get, action.payload);
    yield put(fetchEncounterSuccess(item));
  } catch (error) {
    yield put(fetchEncounterFailure(getErrorMessage(error)));
  }
}

export function* saveEncounterWorker(action: ReturnType<typeof saveEncounterRequest>) {
  const { id, data } = action.payload;
  try {
    let saved: Encounter;
    if (id !== undefined) {
      saved = yield call(encounterService.update, id, data);
    } else {
      saved = yield call(encounterService.create, data);
    }
    yield put(saveEncounterSuccess(saved));
    yield put(showNotification({ message: id !== undefined ? 'Encounter updated successfully' : 'Encounter saved successfully', severity: 'success' }));
    const query: EncounterQuery = yield select(selectQuery);
    yield put(fetchEncountersRequest(query));
  } catch (error) {
    yield put(saveEncounterFailure({ message: getErrorMessage(error), fieldErrors: getFieldErrors(error) }));
  }
}

export default function* encountersSaga() {
  yield takeLatest(fetchEncountersRequest.type, fetchEncountersWorker);
  yield takeLatest(fetchEncounterRequest.type, fetchEncounterWorker);
  yield takeEvery(saveEncounterRequest.type, saveEncounterWorker);
}
