import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { API_URL } from '../config/env';
import type { ApiErrorBody } from '../types';

/**
 * The ONE Axios instance used by every service file.
 *  - request interceptor: adds "Authorization: Bearer <JWT>" to each request
 *  - response interceptor: when the server answers 401 (token missing/expired) it calls the
 *    handler registered by the store, which logs the user out and sends them to /login
 */
export const TOKEN_KEY = 'meditrack.token';
export const USER_KEY = 'meditrack.user';

/** localStorage can throw (private mode, blocked storage), so every access is wrapped. */
export const tokenStorage = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token: string): void {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* ignore */
    }
  },
  clear(): void {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch {
      /* ignore */
    }
  },
};

let unauthorizedHandler: (() => void) | null = null;

/** Called once by the store so this file does not need to import Redux (avoids a circular import). */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  // Spring expects repeated parameters: sort=a,asc&sort=b,asc (not sort[]=a)
  paramsSerializer: { indexes: null },
});

export function attachToken(config: InternalAxiosRequestConfig): InternalAxiosRequestConfig {
  const token = tokenStorage.get();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
}

export function handleResponseError(error: AxiosError<ApiErrorBody>): Promise<never> {
  const isLoginCall = error.config?.url?.includes('/auth/login');
  if (error.response?.status === 401 && !isLoginCall && unauthorizedHandler) {
    unauthorizedHandler();
  }
  return Promise.reject(error);
}

api.interceptors.request.use(attachToken);
api.interceptors.response.use((response) => response, handleResponseError);

/** Turns any thrown value into a message that is safe to show to the user. */
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    if (error.response?.data?.message) {
      return error.response.data.message;
    }
    if (error.response) {
      return `The server returned an error (${error.response.status}). Please try again.`;
    }
    if (error.code === 'ECONNABORTED') {
      return 'The request timed out. Please try again.';
    }
    return `Cannot reach the server at ${API_URL}. Is the backend running?`;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Something went wrong. Please try again.';
}

/** Field-by-field validation messages from the backend (HTTP 400), or null. */
export function getFieldErrors(error: unknown): Record<string, string> | null {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    return error.response?.data?.fieldErrors ?? null;
  }
  return null;
}

/** Removes empty values so that "no filter" is not sent as ?status= */
export function cleanParams<T extends object>(params: T): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value !== '' && value !== undefined && value !== null) {
      result[key] = value;
    }
  });
  return result;
}
