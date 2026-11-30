import { DOMAIN } from '../shared/core';
import { GOOGLE_CLIENT_ID } from './env';
import type { Session } from './types';

const KEY = 'rgukt-ongole-semreg-session';
const ANY_KEY = 'rgukt-ongole-semreg-any-account';
/**
 * The hd hint only filters Google's account chooser; it is NOT a security control (the server checks
 * every token). Testers with an allow-listed non-college account can switch the hint off for this tab.
 */
export const anyAccountMode = () => {
  try { return sessionStorage.getItem(ANY_KEY) === '1'; } catch { return false; }
};
export function setAnyAccountMode(on: boolean) {
  try { if (on) sessionStorage.setItem(ANY_KEY, '1'); else sessionStorage.removeItem(ANY_KEY); } catch { /* ignore */ }
  location.reload();
}

export function decodeJwt(token: string): Record<string, any> {
  const part = token.split('.')[1] || '';
  const b64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=');
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

export function sessionFromCredential(token: string): Session {
  const p = decodeJwt(token);
  return { token, email: String(p.email || '').toLowerCase(), name: p.name || '', picture: p.picture, exp: Number(p.exp) || 0 };
}
export function previewSession(email: string, name: string): Session {
  return { token: 'preview:' + email, email, name, exp: Math.floor(Date.now() / 1000) + 8 * 3600, demo: true };
}
export const isExpired = (s: Session | null) => !s || s.exp * 1000 < Date.now() + 30_000;

export function loadSession(): Session | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) || 'null') as Session | null;
    return s && !isExpired(s) ? s : null;
  } catch {
    return null;
  }
}
export function saveSession(s: Session | null) {
  try {
    if (s) sessionStorage.setItem(KEY, JSON.stringify(s));
    else sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

declare global {
  interface Window {
    google?: any;
  }
}
let gisPromise: Promise<void> | null = null;
export function loadGis(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!gisPromise) {
    gisPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.defer = true;
      s.onload = () => resolve();
      s.onerror = () => {
        gisPromise = null;
        reject(new Error('Could not load Google Sign-In. Check your connection or disable content blockers.'));
      };
      document.head.appendChild(s);
    });
  }
  return gisPromise;
}

let initialised = false;
let handler: (s: Session) => void = () => {};
export async function renderGoogleButton(el: HTMLElement, onSession: (s: Session) => void, width = 300) {
  await loadGis();
  handler = onSession;
  if (!initialised) {
    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: (r: { credential: string }) => handler(sessionFromCredential(r.credential)),
      ...(anyAccountMode() ? {} : { hd: DOMAIN }),
      ux_mode: 'popup',
      auto_select: false,
      cancel_on_tap_outside: true,
      itp_support: true,
      use_fedcm_for_prompt: true,
    });
    initialised = true;
  }
  el.innerHTML = '';
  window.google.accounts.id.renderButton(el, {
    type: 'standard',
    theme: 'outline',
    size: 'large',
    text: 'continue_with',
    shape: 'pill',
    logo_alignment: 'left',
    width,
  });
}
export function googleSignOut() {
  try {
    window.google?.accounts?.id?.disableAutoSelect();
  } catch {
    /* ignore */
  }
}
