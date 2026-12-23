import { api } from './apiClient';
import type { DashboardStats } from '../types';

export const dashboardService = {
  stats: () => api.get<DashboardStats>('/dashboard/stats').then((r) => r.data),
};
