import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import type { ApiErrorBody } from '../types';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, attachToken, cleanParams, getErrorMessage, getFieldErrors, handleResponseError, setUnauthorizedHandler, tokenStorage } from './apiClient';

const config = (url = '/patients'): InternalAxiosRequestConfig => ({ url, headers: new AxiosHeaders() }) as InternalAxiosRequestConfig;

function httpError(status: number, data: object | undefined, url = '/patients'): AxiosError<ApiErrorBody> {
  const cfg = config(url);
  return new AxiosError<ApiErrorBody>('failed', 'ERR_BAD_REQUEST', cfg, {}, { status, statusText: '', headers: {}, config: cfg, data: data as ApiErrorBody });
}

afterEach(() => {
  setUnauthorizedHandler(null);
});

describe('attachToken (request interceptor)', () => {
  it('adds the Bearer token when logged in', () => {
    tokenStorage.set('abc.def.ghi');
    expect(attachToken(config()).headers.get('Authorization')).toBe('Bearer abc.def.ghi');
  });

  it('sends no Authorization header without a token', () => {
    expect(attachToken(config()).headers.get('Authorization')).toBeUndefined();
  });

  it('is registered on the shared axios instance and uses the token from storage', async () => {
    tokenStorage.set('stored-token');
    let seen: string | undefined;
    await api
      .get('/ping', {
        adapter: async (cfg) => {
          seen = cfg.headers.get('Authorization') as string;
          return { data: {}, status: 200, statusText: 'OK', headers: {}, config: cfg };
        },
      })
      .catch(() => undefined);
    expect(seen).toBe('Bearer stored-token');
  });
});

describe('handleResponseError (response interceptor)', () => {
  it('calls the unauthorized handler on 401', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    await expect(handleResponseError(httpError(401, {}))).rejects.toBeInstanceOf(AxiosError);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('does not log out when the login call itself fails with 401', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    await expect(handleResponseError(httpError(401, {}, '/auth/login'))).rejects.toBeDefined();
    expect(handler).not.toHaveBeenCalled();
  });

  it('does not log out on 403 or 500', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    await handleResponseError(httpError(403, {})).catch(() => undefined);
    await handleResponseError(httpError(500, {})).catch(() => undefined);
    expect(handler).not.toHaveBeenCalled();
  });
});

describe('getErrorMessage / getFieldErrors', () => {
  it('uses the backend message when there is one', () => {
    expect(getErrorMessage(httpError(409, { message: 'A patient with this email already exists' }))).toBe('A patient with this email already exists');
  });

  it('falls back to the status code', () => {
    expect(getErrorMessage(httpError(502, undefined))).toContain('502');
  });

  it('explains a network failure', () => {
    const networkError = new AxiosError('Network Error', 'ERR_NETWORK', config());
    expect(getErrorMessage(networkError)).toMatch(/Cannot reach the server/);
  });

  it('explains a timeout', () => {
    expect(getErrorMessage(new AxiosError('timeout', 'ECONNABORTED', config()))).toMatch(/timed out/);
  });

  it('handles non-axios errors', () => {
    expect(getErrorMessage(new Error('boom'))).toBe('boom');
    expect(getErrorMessage('weird')).toMatch(/Something went wrong/);
  });

  it('extracts field errors for forms', () => {
    expect(getFieldErrors(httpError(400, { fieldErrors: { email: 'Enter a valid email address' } }))).toEqual({ email: 'Enter a valid email address' });
    expect(getFieldErrors(httpError(400, {}))).toBeNull();
    expect(getFieldErrors(new Error('x'))).toBeNull();
  });
});

describe('cleanParams', () => {
  it('drops empty filters but keeps zero and false', () => {
    expect(cleanParams({ q: '', status: undefined, gender: null, page: 0, flag: false, name: 'x' })).toEqual({ page: 0, flag: false, name: 'x' });
  });
});
