import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Encounter, EncounterQuery, EncounterRequest, PageResponse } from '../../types';
import { emptyList, type ListState, type SaveFailure, type SaveStatus } from '../common';

export interface EncountersState {
  list: ListState<Encounter>;
  query: EncounterQuery;
  selected: Encounter | null;
  detailLoading: boolean;
  detailError: string | null;
  saveStatus: SaveStatus;
  saveError: string | null;
  fieldErrors: Record<string, string> | null;
}

export const initialEncountersQuery: EncounterQuery = { page: 0, size: 10, sort: 'encounterDate,desc', q: '', doctorId: '', patientId: '' };

const initialState: EncountersState = {
  list: emptyList<Encounter>(),
  query: initialEncountersQuery,
  selected: null,
  detailLoading: false,
  detailError: null,
  saveStatus: 'idle',
  saveError: null,
  fieldErrors: null,
};

const encountersSlice = createSlice({
  name: 'encounters',
  initialState,
  reducers: {
    // ---- list (search / filter / sort / pagination)
    fetchEncountersRequest(state, action: PayloadAction<EncounterQuery>) {
      state.list.loading = true;
      state.list.error = null;
      state.query = action.payload;
    },
    fetchEncountersSuccess(state, action: PayloadAction<PageResponse<Encounter>>) {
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
    fetchEncountersFailure(state, action: PayloadAction<string>) {
      state.list.loading = false;
      state.list.error = action.payload;
      state.list.loaded = true;
    },
    // ---- one record
    fetchEncounterRequest(state, _action: PayloadAction<number>) {
      state.detailLoading = true;
      state.detailError = null;
      state.selected = null;
    },
    fetchEncounterSuccess(state, action: PayloadAction<Encounter>) {
      state.detailLoading = false;
      state.selected = action.payload;
    },
    fetchEncounterFailure(state, action: PayloadAction<string>) {
      state.detailLoading = false;
      state.detailError = action.payload;
    },
    clearEncounterSelected(state) {
      state.selected = null;
      state.detailError = null;
    },
    // ---- create / update
    saveEncounterRequest(state, _action: PayloadAction<{ id?: number; data: EncounterRequest }>) {
      state.saveStatus = 'saving';
      state.saveError = null;
      state.fieldErrors = null;
    },
    saveEncounterSuccess(state, action: PayloadAction<Encounter>) {
      state.saveStatus = 'succeeded';
      if (state.selected && state.selected.id === action.payload.id) {
        state.selected = action.payload;
      }
    },
    saveEncounterFailure(state, action: PayloadAction<SaveFailure>) {
      state.saveStatus = 'failed';
      state.saveError = action.payload.message;
      state.fieldErrors = action.payload.fieldErrors;
    },
    resetEncounterSave(state) {
      state.saveStatus = 'idle';
      state.saveError = null;
      state.fieldErrors = null;
    },
  },
});

export const {
  fetchEncountersRequest,
  fetchEncountersSuccess,
  fetchEncountersFailure,
  fetchEncounterRequest,
  fetchEncounterSuccess,
  fetchEncounterFailure,
  clearEncounterSelected,
  saveEncounterRequest,
  saveEncounterSuccess,
  saveEncounterFailure,
  resetEncounterSave,
} = encountersSlice.actions;
export default encountersSlice.reducer;
