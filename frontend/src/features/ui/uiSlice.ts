import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type NotificationSeverity = 'success' | 'error' | 'info' | 'warning';

export interface NotificationState {
  open: boolean;
  message: string;
  severity: NotificationSeverity;
  key: number; // changes each time so that a repeated message shows again
}

interface UiState {
  notification: NotificationState;
}

const initialState: UiState = {
  notification: { open: false, message: '', severity: 'info', key: 0 },
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    showNotification(state, action: PayloadAction<{ message: string; severity: NotificationSeverity }>) {
      state.notification = { open: true, ...action.payload, key: state.notification.key + 1 };
    },
    hideNotification(state) {
      state.notification.open = false;
    },
  },
});

export const { showNotification, hideNotification } = uiSlice.actions;
export default uiSlice.reducer;
