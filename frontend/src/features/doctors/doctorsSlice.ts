import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Doctor, DoctorQuery, DoctorRequest, PageResponse } from '../../types';
import { emptyList, type ListState, type SaveFailure, type SaveStatus } from '../common';

export interface DoctorsState {
  list: ListState<Doctor>;
  query: DoctorQuery;
  selected: Doctor | null;
  detailLoading: boolean;
  detailError: string | null;
  saveStatus: SaveStatus;
  saveError: string | null;
  fieldErrors: Record<string, string> | null;
  deleting: boolean;
}

export const initialDoctorsQuery: DoctorQuery = { page: 0, size: 10, sort: 'fullName,asc', q: '', status: '' };

const initialState: DoctorsState = {
  list: emptyList<Doctor>(),
  query: initialDoctorsQuery,
  selected: null,
  detailLoading: false,
  detailError: null,
  saveStatus: 'idle',
  saveError: null,
  fieldErrors: null,
  deleting: false,
};

const doctorsSlice = createSlice({
  name: 'doctors',
  initialState,
  reducers: {
    // ---- list (search / filter / sort / pagination)
    fetchDoctorsRequest(state, action: PayloadAction<DoctorQuery>) {
      state.list.loading = true;
      state.list.error = null;
      state.query = action.payload;
    },
    fetchDoctorsSuccess(state, action: PayloadAction<PageResponse<Doctor>>) {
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
    fetchDoctorsFailure(state, action: PayloadAction<string>) {
      state.list.loading = false;
      state.list.error = action.payload;
      state.list.loaded = true;
    },
    // ---- one record
    fetchDoctorRequest(state, _action: PayloadAction<number>) {
      state.detailLoading = true;
      state.detailError = null;
      state.selected = null;
    },
    fetchDoctorSuccess(state, action: PayloadAction<Doctor>) {
      state.detailLoading = false;
      state.selected = action.payload;
    },
    fetchDoctorFailure(state, action: PayloadAction<string>) {
      state.detailLoading = false;
      state.detailError = action.payload;
    },
    clearDoctorSelected(state) {
      state.selected = null;
      state.detailError = null;
    },
    // ---- create / update
    saveDoctorRequest(state, _action: PayloadAction<{ id?: number; data: DoctorRequest }>) {
      state.saveStatus = 'saving';
      state.saveError = null;
      state.fieldErrors = null;
    },
    saveDoctorSuccess(state, action: PayloadAction<Doctor>) {
      state.saveStatus = 'succeeded';
      if (state.selected && state.selected.id === action.payload.id) {
        state.selected = action.payload;
      }
    },
    saveDoctorFailure(state, action: PayloadAction<SaveFailure>) {
      state.saveStatus = 'failed';
      state.saveError = action.payload.message;
      state.fieldErrors = action.payload.fieldErrors;
    },
    resetDoctorSave(state) {
      state.saveStatus = 'idle';
      state.saveError = null;
      state.fieldErrors = null;
    },
    // ---- delete
    deleteDoctorRequest(state, _action: PayloadAction<number>) {
      state.deleting = true;
    },
    deleteDoctorSuccess(state) {
      state.deleting = false;
    },
    deleteDoctorFailure(state) {
      state.deleting = false;
    },
  },
});

export const {
  fetchDoctorsRequest,
  fetchDoctorsSuccess,
  fetchDoctorsFailure,
  fetchDoctorRequest,
  fetchDoctorSuccess,
  fetchDoctorFailure,
  clearDoctorSelected,
  saveDoctorRequest,
  saveDoctorSuccess,
  saveDoctorFailure,
  resetDoctorSave,
  deleteDoctorRequest,
  deleteDoctorSuccess,
  deleteDoctorFailure,
} = doctorsSlice.actions;
export default doctorsSlice.reducer;
