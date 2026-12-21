import { describe, expect, it } from 'vitest';
import { normalizeOdooRoot, odooApiUrl, unwrapOdooResponse, extractApiErrorMessage } from '../lib/odoo-api-utils';

describe('Odoo gateway contract', () => {
  it('normalizes root, suffix, whitespace and reverse-proxy subpaths exactly once', () => {
    for (const input of [' https://odoo.example.com/ ', 'https://odoo.example.com/api/v1/', 'https://odoo.example.com/api/v1']) {
      expect(normalizeOdooRoot(input)).toBe('https://odoo.example.com');
      expect(odooApiUrl(input)).toBe('https://odoo.example.com/api/v1');
    }
    expect(odooApiUrl('https://odoo.example.com/erp/api/v1/')).toBe('https://odoo.example.com/erp/api/v1');
    expect(odooApiUrl('http://localhost:8069')).toBe('http://localhost:8069/api/v1');
  });
  it('rejects non-server URLs and credentials', () => {
    for (const input of ['', 'odoo.example.com', 'file:///etc/passwd', 'https://user:pass@odoo.example.com', 'https://odoo.example.com/?db=one', 'https://odoo.example.com/#token']) {
      expect(() => normalizeOdooRoot(input)).toThrow();
    }
  });
  it('unwraps canonical login, refresh and import response envelopes', () => {
    const tokens = { access_token: 'access', refresh_token: 'refresh' };
    expect(unwrapOdooResponse({ success: true, data: tokens })).toEqual(tokens);
    expect(unwrapOdooResponse(tokens)).toEqual(tokens);
    expect(() => unwrapOdooResponse({ success: false, error: { message: 'Role forbidden' } })).toThrow('Role forbidden');
    expect(() => unwrapOdooResponse({ success: true })).toThrow('empty response');
  });
  it('shows Odoo row validation instead of the generic Axios status', () => {
    const error = Object.assign(new Error('Request failed with status code 400'), { response: { data: { success: false, error: { message: 'Row 3: login is required.' } } } });
    expect(extractApiErrorMessage(error)).toBe('Row 3: login is required.');
    expect(extractApiErrorMessage(new Error('Network Error'))).toBe('Network Error');
    expect(extractApiErrorMessage(null, 'Retry')).toBe('Retry');
  });
});
