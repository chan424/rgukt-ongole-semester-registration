import { APPS_SCRIPT_URL } from './env';
import { ApiError, type Api, type Session } from './types';

async function call<T>(action: string, payload: Record<string, unknown> = {}, s?: Session): Promise<T> {
  let res: Response;
  try {
    // text/plain keeps this a "simple" CORS request (Apps Script cannot answer pre-flights).
    res = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, idToken: s?.token, ...payload }),
      redirect: 'follow',
      credentials: 'omit',
    });
  } catch {
    throw new ApiError('NETWORK', 'Could not reach the registration server. Check your internet connection and try again.');
  }
  let body: { ok: boolean; data?: T; code?: string; error?: string; fields?: Record<string, string> | null };
  try {
    body = await res.json();
  } catch {
    throw new ApiError('SERVER', 'The registration server sent an unexpected reply. Please try again.');
  }
  if (!body.ok) throw new ApiError(body.code || 'SERVER', body.error || 'Request failed.', body.fields);
  return body.data as T;
}

export const liveApi: Api = {
  mode: 'live',
  config: () => call('config'),
  verify: (regId, code) => call('verify', { regId, code }),
  me: (s) => call('me', {}, s),
  register: (s, registration) => call('register', { registration }, s),
  myPdf: (s) => call('myPdf', {}, s),
  resendMine: (s) => call('resendMine', {}, s),
  adminData: (s) => call('adminData', {}, s),
  adminPdf: (s, regId) => call('adminPdf', { regId }, s),
  adminZip: (s, regIds) => call('adminZip', { regIds }, s),
  adminUpdate: (s, regId, patch, resend) => call('adminUpdate', { regId, patch, resend }, s),
  adminDelete: (s, regId, reason) => call('adminDelete', { regId, reason }, s),
  adminReopen: (s, regId, reason) => call('adminReopen', { regId, reason }, s),
  adminResend: (s, regId) => call('adminResend', { regId }, s),
  adminSettings: (s, settings) => call('adminSettings', { settings }, s),
  adminRoster: (s, rows) => call('adminRoster', { rows }, s),
  adminAudit: (s) => call('adminAudit', {}, s),
};
