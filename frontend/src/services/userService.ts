import { api } from './apiClient';
import type { User, UserCreateRequest, UserUpdateRequest } from '../types';

export const userService = {
  list: () => api.get<User[]>('/users').then((r) => r.data),
  create: (body: UserCreateRequest) => api.post<User>('/users', body).then((r) => r.data),
  update: (id: number, body: UserUpdateRequest) => api.put<User>(`/users/${id}`, body).then((r) => r.data),
};
