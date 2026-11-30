import { LOGO_DATA_URI } from '../shared/logo';
import { qrDataUri } from '../shared/core';
import { registrationHtml, type RegistrationRecord } from '../shared/pdf';
import { PREVIEW, PUBLIC_URL } from './env';

export const appBaseUrl = () =>
  PUBLIC_URL ? PUBLIC_URL.replace(/\/?$/, '/') : location.origin + location.pathname.replace(/index\.html$/, '');
export const verifyUrlFor = (r: RegistrationRecord) => `${appBaseUrl()}#/verify/${encodeURIComponent(r.regId)}?c=${r.verifyCode}`;

export function formHtml(r: RegistrationRecord) {
  const url = verifyUrlFor(r);
  return registrationHtml(r, { logoDataUri: LOGO_DATA_URI, qrDataUri: qrDataUri(url, 3), verifyUrl: url, preview: PREVIEW });
}

export function downloadBlob(blob: Blob, fileName: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 1500);
}
export function downloadBase64(b64: string, fileName: string, mime: string) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  downloadBlob(new Blob([bytes], { type: mime }), fileName);
}

const csvCell = (v: unknown) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // CSV/formula injection guard
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export function toCsv(rows: Record<string, unknown>[]) {
  if (!rows.length) return '';
  const head = Object.keys(rows[0]);
  return '\ufeff' + [head.map(csvCell).join(','), ...rows.map((r) => head.map((h) => csvCell(r[h])).join(','))].join('\r\n');
}
export async function downloadXlsx(sheets: Record<string, Record<string, unknown>[]>, fileName: string) {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();
  for (const [name, rows] of Object.entries(sheets)) {
    const ws = XLSX.utils.json_to_sheet(rows);
    const keys = Object.keys(rows[0] || {});
    ws['!cols'] = keys.map((k) => ({ wch: Math.min(48, Math.max(k.length + 2, ...rows.slice(0, 200).map((r) => String(r[k] ?? '').length + 1))) }));
    XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31));
  }
  XLSX.writeFile(wb, fileName);
}
export async function readSheet(file: File): Promise<Record<string, unknown>[]> {
  const XLSX = await import('xlsx');
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
  return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
}
