import { call, put, takeLatest } from 'redux-saga/effects';
import { getErrorMessage } from '../../services/apiClient';
import { dashboardService } from '../../services/dashboardService';
import type { DashboardStats } from '../../types';
import { fetchDashboardFailure, fetchDashboardRequest, fetchDashboardSuccess } from './dashboardSlice';

export function* fetchDashboardWorker() {
  try {
    const stats: DashboardStats = yield call(dashboardService.stats);
    yield put(fetchDashboardSuccess(stats));
  } catch (error) {
    yield put(fetchDashboardFailure(getErrorMessage(error)));
  }
}

export default function* dashboardSaga() {
  yield takeLatest(fetchDashboardRequest.type, fetchDashboardWorker);
}
