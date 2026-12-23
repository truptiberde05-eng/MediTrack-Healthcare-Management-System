import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Appointment, AppointmentQuery, AppointmentRequest, PageResponse, AppointmentStatus } from '../../types';
import { emptyList, type ListState, type SaveFailure, type SaveStatus } from '../common';

export interface AppointmentsState {
  list: ListState<Appointment>;
  query: AppointmentQuery;
  selected: Appointment | null;
  detailLoading: boolean;
  detailError: string | null;
  saveStatus: SaveStatus;
  saveError: string | null;
  fieldErrors: Record<string, string> | null;
  deleting: boolean;
  statusUpdatingId: number | null;
}

export const initialAppointmentsQuery: AppointmentQuery = {
  page: 0,
  size: 10,
  sort: ['appointmentDate,desc', 'appointmentTime,desc'],
  q: '',
  doctorId: '',
  status: '',
  date: '',
};

const initialState: AppointmentsState = {
  list: emptyList<Appointment>(),
  query: initialAppointmentsQuery,
  selected: null,
  detailLoading: false,
  detailError: null,
  saveStatus: 'idle',
  saveError: null,
  fieldErrors: null,
  deleting: false,
  statusUpdatingId: null,
};

const appointmentsSlice = createSlice({
  name: 'appointments',
  initialState,
  reducers: {
    // ---- list (search / filter / sort / pagination)
    fetchAppointmentsRequest(state, action: PayloadAction<AppointmentQuery>) {
      state.list.loading = true;
      state.list.error = null;
      state.query = action.payload;
    },
    fetchAppointmentsSuccess(state, action: PayloadAction<PageResponse<Appointment>>) {
      state.list = {
        items: action.payload.content,
        page: action.payload.page,
        size: action.payload.size,
        totalElements: action.payload.totalElements,
        totalPages: action.payload.totalPages,
        loading: false,
        error: null,
        loaded: true,
      };
    },
    fetchAppointmentsFailure(state, action: PayloadAction<string>) {
      state.list.loading = false;
      state.list.error = action.payload;
      state.list.loaded = true;
    },
    // ---- one record
    fetchAppointmentRequest(state, _action: PayloadAction<number>) {
      state.detailLoading = true;
      state.detailError = null;
      state.selected = null;
    },
    fetchAppointmentSuccess(state, action: PayloadAction<Appointment>) {
      state.detailLoading = false;
      state.selected = action.payload;
    },
    fetchAppointmentFailure(state, action: PayloadAction<string>) {
      state.detailLoading = false;
      state.detailError = action.payload;
    },
    clearAppointmentSelected(state) {
      state.selected = null;
      state.detailError = null;
    },
    // ---- create / update
    saveAppointmentRequest(state, _action: PayloadAction<{ id?: number; data: AppointmentRequest }>) {
      state.saveStatus = 'saving';
      state.saveError = null;
      state.fieldErrors = null;
    },
    saveAppointmentSuccess(state, action: PayloadAction<Appointment>) {
      state.saveStatus = 'succeeded';
      if (state.selected && state.selected.id === action.payload.id) {
        state.selected = action.payload;
      }
    },
    saveAppointmentFailure(state, action: PayloadAction<SaveFailure>) {
      state.saveStatus = 'failed';
      state.saveError = action.payload.message;
      state.fieldErrors = action.payload.fieldErrors;
    },
    resetAppointmentSave(state) {
      state.saveStatus = 'idle';
      state.saveError = null;
      state.fieldErrors = null;
    },
    // ---- delete
    deleteAppointmentRequest(state, _action: PayloadAction<number>) {
      state.deleting = true;
    },
    deleteAppointmentSuccess(state) {
      state.deleting = false;
    },
    deleteAppointmentFailure(state) {
      state.deleting = false;
    },
    // ---- status change (confirm / complete / cancel / no-show)
    updateAppointmentStatusRequest(state, action: PayloadAction<{ id: number; status: AppointmentStatus }>) {
      state.statusUpdatingId = action.payload.id;
    },
    updateAppointmentStatusSuccess(state) {
      state.statusUpdatingId = null;
    },
    updateAppointmentStatusFailure(state) {
      state.statusUpdatingId = null;
    },
  },
});

export const {
  fetchAppointmentsRequest,
  fetchAppointmentsSuccess,
  fetchAppointmentsFailure,
  fetchAppointmentRequest,
  fetchAppointmentSuccess,
  fetchAppointmentFailure,
  clearAppointmentSelected,
  saveAppointmentRequest,
  saveAppointmentSuccess,
  saveAppointmentFailure,
  resetAppointmentSave,
  deleteAppointmentRequest,
  deleteAppointmentSuccess,
  deleteAppointmentFailure,
  updateAppointmentStatusRequest,
  updateAppointmentStatusSuccess,
  updateAppointmentStatusFailure,
} = appointmentsSlice.actions;
export default appointmentsSlice.reducer;
