import { call, put, takeEvery, takeLatest } from 'redux-saga/effects';
import { USER_KEY, getErrorMessage, getFieldErrors, tokenStorage } from '../../services/apiClient';
import { authService } from '../../services/authService';
import type { LoginResponse, User } from '../../types';
import { showNotification } from '../ui/uiSlice';
import {
  changePasswordFailure,
  changePasswordRequest,
  changePasswordSuccess,
  loginFailure,
  loginRequest,
  loginSuccess,
  logoutRequest,
  restoreSessionFailure,
  restoreSessionRequest,
  restoreSessionSuccess,
  sessionCleared,
  sessionExpired,
} from './authSlice';

function saveUser(user: User): void {
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    /* ignore */
  }
}

export function* loginWorker(action: ReturnType<typeof loginRequest>) {
  try {
    const response: LoginResponse = yield call(authService.login, action.payload);
    tokenStorage.set(response.token);
    saveUser(response.user);
    yield put(loginSuccess(response));
  } catch (error) {
    yield put(loginFailure(getErrorMessage(error)));
  }
}

export function* restoreSessionWorker() {
  try {
    const user: User = yield call(authService.me);
    saveUser(user);
    yield put(restoreSessionSuccess(user));
  } catch {
    // A 401 is already handled by the Axios interceptor (sessionExpired). For a network error we
    // keep the saved session and let the pages show their own error state.
    yield put(restoreSessionFailure());
  }
}

export function* logoutWorker() {
  try {
    yield call(authService.logout);
  } catch {
    // Logging out must always work locally, even if the server cannot be reached.
  }
  tokenStorage.clear();
  yield put(sessionCleared());
  yield put(showNotification({ message: 'You have been logged out', severity: 'info' }));
}

export function* sessionExpiredWorker() {
  tokenStorage.clear();
  yield put(sessionCleared());
  yield put(showNotification({ message: 'Your session has expired. Please log in again.', severity: 'warning' }));
}

export function* changePasswordWorker(action: ReturnType<typeof changePasswordRequest>) {
  try {
    yield call(authService.changePassword, action.payload);
    yield put(changePasswordSuccess());
    yield put(showNotification({ message: 'Password updated successfully', severity: 'success' }));
  } catch (error) {
    yield put(changePasswordFailure({ message: getErrorMessage(error), fieldErrors: getFieldErrors(error) }));
  }
}

export default function* authSaga() {
  yield takeLatest(loginRequest.type, loginWorker);
  yield takeLatest(restoreSessionRequest.type, restoreSessionWorker);
  yield takeEvery(logoutRequest.type, logoutWorker);
  yield takeEvery(sessionExpired.type, sessionExpiredWorker);
  yield takeEvery(changePasswordRequest.type, changePasswordWorker);
}
