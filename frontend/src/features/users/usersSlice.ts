import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { User, UserCreateRequest, UserUpdateRequest } from '../../types';
import type { SaveFailure, SaveStatus } from '../common';

export interface UsersState {
  items: User[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
  saveStatus: SaveStatus;
  saveError: string | null;
  fieldErrors: Record<string, string> | null;
}

const initialState: UsersState = {
  items: [],
  loading: false,
  loaded: false,
  error: null,
  saveStatus: 'idle',
  saveError: null,
  fieldErrors: null,
};

const usersSlice = createSlice({
  name: 'users',
  initialState,
  reducers: {
    fetchUsersRequest(state) {
      state.loading = true;
      state.error = null;
    },
    fetchUsersSuccess(state, action: PayloadAction<User[]>) {
      state.loading = false;
      state.loaded = true;
      state.items = action.payload;
    },
    fetchUsersFailure(state, action: PayloadAction<string>) {
      state.loading = false;
      state.loaded = true;
      state.error = action.payload;
    },
    createUserRequest(state, _action: PayloadAction<UserCreateRequest>) {
      state.saveStatus = 'saving';
      state.saveError = null;
      state.fieldErrors = null;
    },
    updateUserRequest(state, _action: PayloadAction<{ id: number; data: UserUpdateRequest }>) {
      state.saveStatus = 'saving';
      state.saveError = null;
      state.fieldErrors = null;
    },
    saveUserSuccess(state) {
      state.saveStatus = 'succeeded';
    },
    saveUserFailure(state, action: PayloadAction<SaveFailure>) {
      state.saveStatus = 'failed';
      state.saveError = action.payload.message;
      state.fieldErrors = action.payload.fieldErrors;
    },
    resetUserSave(state) {
      state.saveStatus = 'idle';
      state.saveError = null;
      state.fieldErrors = null;
    },
  },
});

export const {
  fetchUsersRequest,
  fetchUsersSuccess,
  fetchUsersFailure,
  createUserRequest,
  updateUserRequest,
  saveUserSuccess,
  saveUserFailure,
  resetUserSave,
} = usersSlice.actions;
export default usersSlice.reducer;
