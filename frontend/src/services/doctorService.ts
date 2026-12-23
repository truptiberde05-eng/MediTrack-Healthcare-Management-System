import { api, cleanParams } from './apiClient';
import type { Doctor, DoctorQuery, DoctorRequest, PageResponse } from '../types';

export const doctorService = {
  list: (query: DoctorQuery) =>
    api.get<PageResponse<Doctor>>('/doctors', { params: cleanParams(query) }).then((r) => r.data),
  get: (id: number) => api.get<Doctor>(`/doctors/${id}`).then((r) => r.data),
  create: (body: DoctorRequest) => api.post<Doctor>('/doctors', body).then((r) => r.data),
  update: (id: number, body: DoctorRequest) => api.put<Doctor>(`/doctors/${id}`, body).then((r) => r.data),
  remove: (id: number) => api.delete<void>(`/doctors/${id}`).then(() => undefined),
};
