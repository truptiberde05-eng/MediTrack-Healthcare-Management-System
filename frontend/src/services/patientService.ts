import { api, cleanParams } from './apiClient';
import type { PageResponse, Patient, PatientHistory, PatientQuery, PatientRequest } from '../types';

export const patientService = {
  list: (query: PatientQuery) =>
    api.get<PageResponse<Patient>>('/patients', { params: cleanParams(query) }).then((r) => r.data),
  get: (id: number) => api.get<Patient>(`/patients/${id}`).then((r) => r.data),
  history: (id: number) => api.get<PatientHistory>(`/patients/${id}/history`).then((r) => r.data),
  create: (body: PatientRequest) => api.post<Patient>('/patients', body).then((r) => r.data),
  update: (id: number, body: PatientRequest) => api.put<Patient>(`/patients/${id}`, body).then((r) => r.data),
  remove: (id: number) => api.delete<void>(`/patients/${id}`).then(() => undefined),
};
