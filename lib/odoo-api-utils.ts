/** The Odoo gateway accepts either the server root or its /api/v1 URL. */
export function normalizeOdooRoot(value: string): string {
  const input = value.trim();
  let url: URL;
  try { url = new URL(input); } catch { throw new Error('Enter a valid Odoo server URL, including https://.'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error('Use an http(s) Odoo server URL without credentials, query parameters, or a fragment.');
  }
  const path = url.pathname.replace(/\/+$/, '').replace(/\/api\/v1$/, '');
  return `${url.origin}${path}`;
}

export function odooApiUrl(value: string): string {
  return `${normalizeOdooRoot(value)}/api/v1`;
}

export function unwrapOdooResponse<T>(value: unknown): T {
  if (value && typeof value === 'object' && 'success' in value) {
    const envelope = value as { success: boolean; data?: T; error?: { message?: string } };
    if (!envelope.success) throw new Error(envelope.error?.message || 'Odoo rejected the request.');
    if (envelope.data === undefined) throw new Error('Odoo returned an empty response.');
    return envelope.data;
  }
  return value as T;
}

export function extractApiErrorMessage(error: unknown, fallback = 'Unable to complete the request.'): string {
  if (typeof error === 'string' && error.trim()) return error;
  if (!error || typeof error !== 'object') return fallback;
  const root = error as Record<string, unknown>;
  const response = root.response as Record<string, unknown> | undefined;
  const data = response?.data as Record<string, unknown> | undefined;
  // Axios's generic "Request failed with status code" must not hide row validation.
  for (const candidate of [data?.error, data?.message, root.error, root.detail, root.message]) {
    if (typeof candidate === 'string' && candidate.trim()) return candidate;
    if (candidate && typeof candidate === 'object') {
      const nested = candidate as Record<string, unknown>;
      for (const key of ['message', 'detail', 'error', 'name']) {
        if (typeof nested[key] === 'string' && (nested[key] as string).trim()) return nested[key] as string;
      }
    }
  }
  return fallback;
}
