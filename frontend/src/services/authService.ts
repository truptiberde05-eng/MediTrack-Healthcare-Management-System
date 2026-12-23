import { api } from './apiClient';
import type { ChangePasswordRequest, LoginRequest, LoginResponse, User } from '../types';

export const authService = {
  login: (body: LoginRequest) => api.post<LoginResponse>('/auth/login', body).then((r) => r.data),
  logout: () => api.post<{ message: string }>('/auth/logout').then((r) => r.data),
  me: () => api.get<User>('/auth/me').then((r) => r.data),
  changePassword: (body: ChangePasswordRequest) =>
    api.put<{ message: string }>('/auth/password', body).then((r) => r.data),
};
