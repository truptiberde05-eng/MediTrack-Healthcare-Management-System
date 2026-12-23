import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { DashboardStats } from '../../types';

interface DashboardState {
  stats: DashboardStats | null;
  loading: boolean;
  error: string | null;
}

const initialState: DashboardState = { stats: null, loading: false, error: null };

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    fetchDashboardRequest(state) {
      state.loading = true;
      state.error = null;
    },
    fetchDashboardSuccess(state, action: PayloadAction<DashboardStats>) {
      state.loading = false;
      state.stats = action.payload;
    },
    fetchDashboardFailure(state, action: PayloadAction<string>) {
      state.loading = false;
      state.error = action.payload;
    },
  },
});

export const { fetchDashboardRequest, fetchDashboardSuccess, fetchDashboardFailure } = dashboardSlice.actions;
export default dashboardSlice.reducer;
