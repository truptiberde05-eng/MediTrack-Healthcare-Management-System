import { call, put, takeEvery, takeLatest } from 'redux-saga/effects';
import { getErrorMessage, getFieldErrors } from '../../services/apiClient';
import { userService } from '../../services/userService';
import type { User } from '../../types';
import { showNotification } from '../ui/uiSlice';
import {
  createUserRequest,
  fetchUsersFailure,
  fetchUsersRequest,
  fetchUsersSuccess,
  saveUserFailure,
  saveUserSuccess,
  updateUserRequest,
} from './usersSlice';

export function* fetchUsersWorker() {
  try {
    const users: User[] = yield call(userService.list);
    yield put(fetchUsersSuccess(users));
  } catch (error) {
    yield put(fetchUsersFailure(getErrorMessage(error)));
  }
}

export function* createUserWorker(action: ReturnType<typeof createUserRequest>) {
  try {
    yield call(userService.create, action.payload);
    yield put(saveUserSuccess());
    yield put(showNotification({ message: 'User created successfully', severity: 'success' }));
    yield put(fetchUsersRequest());
  } catch (error) {
    yield put(saveUserFailure({ message: getErrorMessage(error), fieldErrors: getFieldErrors(error) }));
  }
}

export function* updateUserWorker(action: ReturnType<typeof updateUserRequest>) {
  try {
    yield call(userService.update, action.payload.id, action.payload.data);
    yield put(saveUserSuccess());
    yield put(showNotification({ message: 'User updated successfully', severity: 'success' }));
    yield put(fetchUsersRequest());
  } catch (error) {
    yield put(saveUserFailure({ message: getErrorMessage(error), fieldErrors: getFieldErrors(error) }));
  }
}

export default function* usersSaga() {
  yield takeLatest(fetchUsersRequest.type, fetchUsersWorker);
  yield takeEvery(createUserRequest.type, createUserWorker);
  yield takeEvery(updateUserRequest.type, updateUserWorker);
}
