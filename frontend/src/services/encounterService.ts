import { api, cleanParams } from './apiClient';
import type { Encounter, EncounterQuery, EncounterRequest, PageResponse } from '../types';

export const encounterService = {
  list: (query: EncounterQuery) =>
    api.get<PageResponse<Encounter>>('/encounters', { params: cleanParams(query) }).then((r) => r.data),
  get: (id: number) => api.get<Encounter>(`/encounters/${id}`).then((r) => r.data),
  create: (body: EncounterRequest) => api.post<Encounter>('/encounters', body).then((r) => r.data),
  update: (id: number, body: EncounterRequest) =>
    api.put<Encounter>(`/encounters/${id}`, body).then((r) => r.data),
};
