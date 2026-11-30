export const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
export const APPS_SCRIPT_URL = (import.meta.env.VITE_APPS_SCRIPT_URL || '').trim();
/** Public address printed in QR codes / links (custom domain). Falls back to wherever the site is served. */
export const PUBLIC_URL = /^https:\/\/[^\s"'<>]+$/.test((import.meta.env.VITE_PUBLIC_URL || '').trim()) ? (import.meta.env.VITE_PUBLIC_URL || '').trim() : '';
/** Preview (demo) mode until BOTH public identifiers are configured as repository variables. */
export const PREVIEW = !GOOGLE_CLIENT_ID || !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(APPS_SCRIPT_URL);
