import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { USER_KEY, tokenStorage } from '../../services/apiClient';
import type { ChangePasswordRequest, LoginRequest, LoginResponse, User } from '../../types';
import type { SaveFailure, SaveStatus } from '../common';

export interface AuthState {
  user: User | null;
  token: string | null;
  loginStatus: 'idle' | 'loading' | 'failed';
  loginError: string | null;
  sessionChecked: boolean; // true once we know whether the saved token is still valid
  passwordStatus: SaveStatus;
  passwordError: string | null;
  passwordFieldErrors: Record<string, string> | null;
}

/** Reads the saved session so a page refresh keeps the user logged in. */
export function loadSavedSession(): { token: string | null; user: User | null } {
  const token = tokenStorage.get();
  let user: User | null = null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    user = raw ? (JSON.parse(raw) as User) : null;
  } catch {
    user = null;
  }
  return token && user ? { token, user } : { token: null, user: null };
}

export function buildInitialAuthState(): AuthState {
  const { token, user } = loadSavedSession();
  return {
    user,
    token,
    loginStatus: 'idle',
    loginError: null,
    sessionChecked: !token, // nothing to check when there is no saved token
    passwordStatus: 'idle',
    passwordError: null,
    passwordFieldErrors: null,
  };
}

const authSlice = createSlice({
  name: 'auth',
  initialState: buildInitialAuthState,
  reducers: {
    loginRequest(state, _action: PayloadAction<LoginRequest>) {
      state.loginStatus = 'loading';
      state.loginError = null;
    },
    loginSuccess(state, action: PayloadAction<LoginResponse>) {
      state.loginStatus = 'idle';
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.sessionChecked = true;
    },
    loginFailure(state, action: PayloadAction<string>) {
      state.loginStatus = 'failed';
      state.loginError = action.payload;
    },
    restoreSessionRequest() {
      /* handled by the saga */
    },
    restoreSessionSuccess(state, action: PayloadAction<User>) {
      state.user = action.payload;
      state.sessionChecked = true;
    },
    restoreSessionFailure(state) {
      state.sessionChecked = true;
    },
    logoutRequest() {
      /* handled by the saga */
    },
    /** Clears the session (after logout, or after the backend answered 401). */
    sessionCleared(state) {
      state.user = null;
      state.token = null;
      state.sessionChecked = true;
      state.loginStatus = 'idle';
      state.loginError = null;
    },
    /** Dispatched by the Axios interceptor when the server says the token is no longer valid. */
    sessionExpired() {
      /* handled by the saga */
    },
    changePasswordRequest(state, _action: PayloadAction<ChangePasswordRequest>) {
      state.passwordStatus = 'saving';
      state.passwordError = null;
      state.passwordFieldErrors = null;
    },
    changePasswordSuccess(state) {
      state.passwordStatus = 'succeeded';
    },
    changePasswordFailure(state, action: PayloadAction<SaveFailure>) {
      state.passwordStatus = 'failed';
      state.passwordError = action.payload.message;
      state.passwordFieldErrors = action.payload.fieldErrors;
    },
    resetPasswordStatus(state) {
      state.passwordStatus = 'idle';
      state.passwordError = null;
      state.passwordFieldErrors = null;
    },
  },
});

export const {
  loginRequest,
  loginSuccess,
  loginFailure,
  restoreSessionRequest,
  restoreSessionSuccess,
  restoreSessionFailure,
  logoutRequest,
  sessionCleared,
  sessionExpired,
  changePasswordRequest,
  changePasswordSuccess,
  changePasswordFailure,
  resetPasswordStatus,
} = authSlice.actions;
export default authSlice.reducer;
