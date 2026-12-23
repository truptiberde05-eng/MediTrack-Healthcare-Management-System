import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Patient, PatientQuery, PatientRequest, PageResponse, PatientHistory } from '../../types';
import { emptyList, type ListState, type SaveFailure, type SaveStatus } from '../common';

export interface PatientsState {
  list: ListState<Patient>;
  query: PatientQuery;
  selected: Patient | null;
  detailLoading: boolean;
  detailError: string | null;
  saveStatus: SaveStatus;
  saveError: string | null;
  fieldErrors: Record<string, string> | null;
  deleting: boolean;
  history: PatientHistory | null;
  historyLoading: boolean;
  historyError: string | null;
}

export const initialPatientsQuery: PatientQuery = { page: 0, size: 10, sort: 'id,desc', q: '', status: '', gender: '' };

const initialState: PatientsState = {
  list: emptyList<Patient>(),
  query: initialPatientsQuery,
  selected: null,
  detailLoading: false,
  detailError: null,
  saveStatus: 'idle',
  saveError: null,
  fieldErrors: null,
  deleting: false,
  history: null,
  historyLoading: false,
  historyError: null,
};

const patientsSlice = createSlice({
  name: 'patients',
  initialState,
  reducers: {
    // ---- list (search / filter / sort / pagination)
    fetchPatientsRequest(state, action: PayloadAction<PatientQuery>) {
      state.list.loading = true;
      state.list.error = null;
      state.query = action.payload;
    },
    fetchPatientsSuccess(state, action: PayloadAction<PageResponse<Patient>>) {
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
    fetchPatientsFailure(state, action: PayloadAction<string>) {
      state.list.loading = false;
      state.list.error = action.payload;
      state.list.loaded = true;
    },
    // ---- one record
    fetchPatientRequest(state, _action: PayloadAction<number>) {
      state.detailLoading = true;
      state.detailError = null;
      state.selected = null;
    },
    fetchPatientSuccess(state, action: PayloadAction<Patient>) {
      state.detailLoading = false;
      state.selected = action.payload;
    },
    fetchPatientFailure(state, action: PayloadAction<string>) {
      state.detailLoading = false;
      state.detailError = action.payload;
    },
    clearPatientSelected(state) {
      state.selected = null;
      state.detailError = null;
    },
    // ---- create / update
    savePatientRequest(state, _action: PayloadAction<{ id?: number; data: PatientRequest }>) {
      state.saveStatus = 'saving';
      state.saveError = null;
      state.fieldErrors = null;
    },
    savePatientSuccess(state, action: PayloadAction<Patient>) {
      state.saveStatus = 'succeeded';
      if (state.selected && state.selected.id === action.payload.id) {
        state.selected = action.payload;
      }
    },
    savePatientFailure(state, action: PayloadAction<SaveFailure>) {
      state.saveStatus = 'failed';
      state.saveError = action.payload.message;
      state.fieldErrors = action.payload.fieldErrors;
    },
    resetPatientSave(state) {
      state.saveStatus = 'idle';
      state.saveError = null;
      state.fieldErrors = null;
    },
    // ---- delete
    deletePatientRequest(state, _action: PayloadAction<number>) {
      state.deleting = true;
    },
    deletePatientSuccess(state) {
      state.deleting = false;
    },
    deletePatientFailure(state) {
      state.deleting = false;
    },
    // ---- medical history (appointments + encounters + invoices of one patient)
    fetchPatientHistoryRequest(state, _action: PayloadAction<number>) {
      state.history = null;
      state.historyLoading = true;
      state.historyError = null;
    },
    fetchPatientHistorySuccess(state, action: PayloadAction<PatientHistory>) {
      state.history = action.payload;
      state.historyLoading = false;
    },
    fetchPatientHistoryFailure(state, action: PayloadAction<string>) {
      state.historyLoading = false;
      state.historyError = action.payload;
    },
  },
});

export const {
  fetchPatientsRequest,
  fetchPatientsSuccess,
  fetchPatientsFailure,
  fetchPatientRequest,
  fetchPatientSuccess,
  fetchPatientFailure,
  clearPatientSelected,
  savePatientRequest,
  savePatientSuccess,
  savePatientFailure,
  resetPatientSave,
  deletePatientRequest,
  deletePatientSuccess,
  deletePatientFailure,
  fetchPatientHistoryRequest,
  fetchPatientHistorySuccess,
  fetchPatientHistoryFailure,
} = patientsSlice.actions;
export default patientsSlice.reducer;
