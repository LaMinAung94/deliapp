import { beforeEach, describe, expect, it, vi } from 'vitest';
import axios, { AxiosError, AxiosHeaders, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));
vi.mock('expo-secure-store', () => ({}));
import { apiLogin, createApiClient, apiGetImportCapabilities, apiPreviewImport, apiExecuteImport, resetApiClient, tokenStorage } from '../lib/api-client';

function response(config: InternalAxiosRequestConfig, data: unknown, status = 200) {
  return { config, data, status, statusText: String(status), headers: new AxiosHeaders() };
}
function unauthorized(config: InternalAxiosRequestConfig) {
  return Promise.reject(new AxiosError('Expired', 'ERR_BAD_REQUEST', config, undefined, response(config, { success: false }, 401)));
}

beforeEach(() => {
  const values = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  });
});

describe('actual Odoo Axios transport', () => {
  it('sends login to one API suffix and extracts wrapped tokens', async () => {
    const urls: string[] = [];
    axios.defaults.adapter = async (config) => {
      urls.push(axios.getUri(config));
      return response(config, { success: true, data: { access_token: 'access', refresh_token: 'refresh' } });
    };
    const result = await apiLogin(' https://odoo.test/api/v1/ ', { email: 'customer@test', password: 'password' });
    expect(urls).toEqual(['https://odoo.test/api/v1/auth/login']);
    expect(result.access_token).toBe('access');
    expect(await tokenStorage.getBaseUrl()).toBe('https://odoo.test');
  });

  it('refreshes simultaneous 401 requests once, using the canonical response envelope', async () => {
    await tokenStorage.saveTokens('old-access', 'old-refresh');
    let refreshes = 0;
    const urls: string[] = [];
    const adapter: AxiosAdapter = async (config) => {
      urls.push(axios.getUri(config));
      if (config.url?.endsWith('/auth/refresh')) {
        refreshes += 1;
        await new Promise((resolve) => setTimeout(resolve, 10));
        return response(config, { success: true, data: { access_token: 'new-access', refresh_token: 'new-refresh' } });
      }
      if (config.headers.get('Authorization') === 'Bearer old-access') return unauthorized(config);
      return response(config, { success: true, data: { ok: true } });
    };
    axios.defaults.adapter = adapter;
    const client = createApiClient('https://odoo.test/api/v1');
    const results = await Promise.all([client.get('/one'), client.get('/two')]);
    expect(results.every((result) => result.status === 200)).toBe(true);
    expect(refreshes).toBe(1);
    expect(urls).toContain('https://odoo.test/api/v1/auth/refresh');
    expect(await tokenStorage.getAccessToken()).toBe('new-access');
  });

  it('rejects all queued calls and clears tokens if refresh fails (no hanging subscribers)', async () => {
    await tokenStorage.saveTokens('old-access', 'old-refresh');
    let refreshes = 0;
    axios.defaults.adapter = async (config) => {
      if (config.url?.endsWith('/auth/refresh')) {
        refreshes += 1;
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      return unauthorized(config);
    };
    const client = createApiClient('https://odoo.test');
    const results = await Promise.allSettled([client.get('/one'), client.get('/two')]);
    expect(results.map((result) => result.status)).toEqual(['rejected', 'rejected']);
    expect(refreshes).toBe(1);
    expect(await tokenStorage.getAccessToken()).toBeNull();
    expect(await tokenStorage.getRefreshToken()).toBeNull();
  });

  it('does not restore tokens after logout while refresh is in flight', async () => {
    await tokenStorage.saveTokens('old-access', 'old-refresh');
    axios.defaults.adapter = async (config) => {
      if (config.url?.endsWith('/auth/refresh')) {
        await tokenStorage.clearTokens();
        return response(config, { success: true, data: { access_token: 'late-access', refresh_token: 'late-refresh' } });
      }
      return unauthorized(config);
    };
    const client = createApiClient('https://odoo.test');
    await expect(client.get('/private')).rejects.toThrow();
    expect(await tokenStorage.getAccessToken()).toBeNull();
    expect(await tokenStorage.getRefreshToken()).toBeNull();
  });

  it('calls role capabilities and preview/execute routes with the same unmodified payload', async () => {
    await tokenStorage.saveTokens('access', 'refresh');
    const calls: Array<{ url: string; body: unknown }> = [];
    axios.defaults.adapter = async (config) => {
      calls.push({ url: axios.getUri(config), body: config.data ? JSON.parse(config.data) : null });
      return response(config, { success: true, data: { summary: 'validated' } });
    };
    resetApiClient('https://odoo.test');
    const payload = { import_type: 'staff_courier' as const, filename: 'courier.csv', file_base64: 'abc', company_id: 8, update_existing: false };
    await apiGetImportCapabilities();
    await apiPreviewImport(payload);
    await apiExecuteImport(payload);
    expect(calls.map((call) => call.url)).toEqual([
      'https://odoo.test/api/v1/imports/capabilities',
      'https://odoo.test/api/v1/imports/preview',
      'https://odoo.test/api/v1/imports/execute',
    ]);
    expect(calls[1].body).toEqual(payload);
    expect(calls[2].body).toEqual(payload);
  });
});
