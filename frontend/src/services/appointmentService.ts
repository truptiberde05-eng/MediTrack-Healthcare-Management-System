import { api, cleanParams } from './apiClient';
import type { Appointment, AppointmentQuery, AppointmentRequest, AppointmentStatus, PageResponse } from '../types';

export const appointmentService = {
  list: (query: AppointmentQuery) =>
    api.get<PageResponse<Appointment>>('/appointments', { params: cleanParams(query) }).then((r) => r.data),
  get: (id: number) => api.get<Appointment>(`/appointments/${id}`).then((r) => r.data),
  create: (body: AppointmentRequest) => api.post<Appointment>('/appointments', body).then((r) => r.data),
  update: (id: number, body: AppointmentRequest) =>
    api.put<Appointment>(`/appointments/${id}`, body).then((r) => r.data),
  updateStatus: (id: number, status: AppointmentStatus) =>
    api.patch<Appointment>(`/appointments/${id}/status`, { status }).then((r) => r.data),
  remove: (id: number) => api.delete<void>(`/appointments/${id}`).then(() => undefined),
};
