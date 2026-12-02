import curriculumJson from '../data/curriculum.json';
import {
  ACADEMIC,
  canSeeDept,
  codeFromBytes,
  formatRegId,
  allSubjectsForDept,
  applyRosterOverride,
  parseStudentEmail,
  regSeq,
  roleFor,
  validateRegistration,
  verifyPayload,
  type Curriculum,
} from '../shared/core';
import { sampleState } from './sampleData';
import { ApiError, type Api, type AuditEntry, type RegistrationRecord, type RosterRow, type Session, type Settings } from './types';

const curriculum = curriculumJson as Curriculum;
const KEY = 'rgukt-ongole-semreg-preview-v1';
interface State {
  regs: RegistrationRecord[];
  roster: RosterRow[];
  settings: Settings;
  audit: AuditEntry[];
}
let mem: State | null = null;

function defaultSettings(): Settings {
  const close = new Date(Date.now() + 9 * 86400000);
  close.setHours(17, 0, 0, 0);
  return {
    open: true,
    opensAt: '',
    closesAt: close.toISOString(),
    announcement: 'Preview: registration for SEM-2, AY 2026-27 is open. Submit the printed form to your HoD office within 3 working days.',
    tone: 'info',
  };
}
function load(): State {
  if (mem) return mem;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return (mem = JSON.parse(raw));
  } catch {
    /* private mode */
  }
  const s = sampleState();
  mem = { ...s, settings: defaultSettings(), audit: [] };
  return mem;
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(mem));
  } catch {
    /* quota / private mode: keep in memory */
  }
}
export function resetPreview() {
  mem = null;
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
const wait = (ms = 350 + Math.random() * 350) => new Promise((r) => setTimeout(r, ms));
function withOpen(s: Settings): Settings {
  const now = Date.now();
  return {
    ...s,
    isOpenNow:
      s.open && (!s.opensAt || now >= new Date(s.opensAt).getTime()) && (!s.closesAt || now <= new Date(s.closesAt).getTime()),
  };
}
async function sign(r: RegistrationRecord) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode('preview-only-secret'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(
    await crypto.subtle.sign(
      'HMAC',
      key,
      enc.encode(verifyPayload({ ...r, subjectCodes: r.subjects.map((s) => s.code).join(',') })),
    ),
  );
  return codeFromBytes(sig);
}
const emailOf = (s: Session) => {
  if (!s?.demo || !s.token.startsWith('preview:')) throw new ApiError('AUTH', 'Please sign in again.');
  return s.token.slice(8);
};
function admin(s: Session) {
  const role = roleFor(emailOf(s));
  if (role.role !== 'super' && role.role !== 'hod') throw new ApiError('FORBIDDEN', 'Dashboard access is limited to the Dean office and HoDs.');
  return role;
}
function sup(s: Session) {
  const role = admin(s);
  if (role.role !== 'super') throw new ApiError('FORBIDDEN', 'Only the Dean office can do this.');
  return role;
}
function find(regId: string) {
  const g = load().regs.find((x) => x.regId === regId);
  if (!g) throw new ApiError('NOT_FOUND', 'Registration not found.');
  return g;
}
function log(actor: string, action: string, regId: string, details: unknown) {
  load().audit.unshift({ at: new Date().toISOString(), actor, action, regId, details: typeof details === 'string' ? details : JSON.stringify(details) });
}
const active = (email: string) =>
  load().regs.find((g) => g.email === email && g.termKey === ACADEMIC.termKey && g.status === 'Registered') || null;

async function ensureCodes(list: RegistrationRecord[]) {
  for (const g of list) if (!g.verifyCode) g.verifyCode = await sign(g);
}

export const demoApi: Api = {
  mode: 'preview',
  async config() {
    await wait(120);
    return { term: ACADEMIC, settings: withOpen(load().settings), curriculum, features: { crossYearSubjects: true } };
  },
  async verify(regId, code) {
    await wait();
    const g = load().regs.find((x) => x.regId === regId);
    if (!g) return { valid: false };
    await ensureCodes([g]);
    if (g.verifyCode !== String(code).toUpperCase()) return { valid: false };
    return {
      valid: g.status === 'Registered', status: g.status, regId: g.regId, studentId: g.studentId, name: g.name, year: g.year, dept: g.dept,
      totalCredits: g.totalCredits, subjects: g.subjects.map((x) => x.code), createdAt: g.createdAt, updatedAt: g.updatedAt,
    };
  },
  async me(s) {
    await wait(250);
    const email = emailOf(s);
    const role = roleFor(email);
    const base = { email, name: s.name, picture: s.picture, role: role.role, depts: role.depts, settings: withOpen(load().settings), reason: role.reason };
    if (role.role !== 'student') return base;
    const g = active(email);
    if (g) await ensureCodes([g]);
    const prior = !g ? (load().regs
      .filter((x) => x.email === email && x.termKey === ACADEMIC.termKey && x.status === 'Re-opened')
      .sort((a, b) => Date.parse(b.updatedAt || b.createdAt || '') - Date.parse(a.updatedAt || a.createdAt || ''))[0] || null) : null;
    if (prior) await ensureCodes([prior]);
    return { ...base, identity: applyRosterOverride(parseStudentEmail(email, curriculum), load().roster, curriculum), registration: g, priorRegistration: prior };
  },
  async register(s, input) {
    await wait(1600);
    const email = emailOf(s);
    if (!withOpen(load().settings).isOpenNow) throw new ApiError('CLOSED', 'Registration is closed right now. Please contact the Dean office.');
    const who = applyRosterOverride(parseStudentEmail(email, curriculum), load().roster, curriculum);
    const v = validateRegistration(input, who, curriculum, { anyYearOfDept: true });
    if (!v.ok || !v.value) throw new ApiError('INVALID', 'Please correct the highlighted fields.', v.errors);
    const dup = active(email);
    if (dup) throw new ApiError('DUPLICATE', `You have already registered for ${ACADEMIC.semesterLabel} (${dup.regId}).`);
    const st = load();
    const same = st.regs.filter((x) => x.termKey === ACADEMIC.termKey && x.dept === v.value!.dept && x.year === who.yearCode);
    const seq = Math.max(0, ...same.map((x) => regSeq(x.regId))) + 1;
    const g: RegistrationRecord = {
      regId: formatRegId(v.value.dept, who.yearCode!, seq),
      termKey: ACADEMIC.termKey,
      createdAt: new Date().toISOString(),
      email,
      studentId: who.id,
      name: v.value.name,
      mobile: v.value.mobile,
      year: who.yearCode!,
      dept: v.value.dept,
      subjects: v.value.subjects.map((x) => ({ code: x.code, name: x.name, credits: x.credits, year: x.year })),
      totalCredits: v.value.totalCredits,
      status: 'Registered',
      verifyCode: '',
      emailStatus: 'Preview - no e-mail sent',
    };
    g.verifyCode = await sign(g);
    st.regs.push(g);
    if (!st.roster.some((r) => r.studentId === who.id)) st.roster.push({ studentId: who.id, name: g.name, year: g.year, dept: g.dept });
    save();
    return { registration: g, pdfBase64: null };
  },
  async myPdf(s) {
    await wait();
    const g = active(emailOf(s));
    if (!g) throw new ApiError('NOT_FOUND', 'No registration found for this semester.');
    return { fileName: g.regId + '.pdf', pdfBase64: null };
  },
  async resendMine() {
    await wait();
    return { emailStatus: 'Preview - no e-mail sent' };
  },
  async adminData(s) {
    await wait(500);
    const role = admin(s);
    const st = load();
    return {
      role: role.role,
      depts: role.depts,
      regs: st.regs.filter((g) => g.termKey === ACADEMIC.termKey && canSeeDept(role, g.dept)),
      roster: st.roster.filter((r) => role.role === 'super' || role.depts.includes(r.dept)),
      settings: withOpen(st.settings),
      curriculum,
      mailQuota: 100,
    };
  },
  async adminPdf(s, regId) {
    await wait(200);
    const role = admin(s);
    const g = find(regId);
    if (!canSeeDept(role, g.dept)) throw new ApiError('FORBIDDEN', 'This registration belongs to another department.');
    await ensureCodes([g]);
    return { fileName: g.regId + '.pdf', pdfBase64: null };
  },
  async adminZip() {
    throw new ApiError('PREVIEW', 'Bulk PDF download works once the Apps Script backend is connected. In preview you can open and print each form.');
  },
  async adminUpdate(s, regId, patch, resend) {
    await wait(700);
    const role = sup(s);
    const g = find(regId);
    const who = applyRosterOverride(parseStudentEmail(g.email, curriculum), load().roster, curriculum);
    const dept = patch.dept || g.dept;
    const ids = patch.subjectIds || allSubjectsForDept(curriculum, dept).filter((x) => g.subjects.some((y) => y.code === x.code && y.name === x.name)).map((x) => x.id);
    const v = validateRegistration({ dept, name: patch.name ?? g.name, mobile: patch.mobile ?? g.mobile, subjectIds: ids, declaration: true }, who, curriculum, { anyYearOfDept: true });
    if (!v.ok || !v.value) throw new ApiError('INVALID', Object.values(v.errors).join(' '), v.errors);
    const before = { name: g.name, mobile: g.mobile, dept: g.dept, subjects: g.subjects.map((x) => x.code) };
    Object.assign(g, {
      name: v.value.name, mobile: v.value.mobile, dept: v.value.dept,
      subjects: v.value.subjects.map((x) => ({ code: x.code, name: x.name, credits: x.credits, year: x.year })),
      totalCredits: v.value.totalCredits, updatedAt: new Date().toISOString(), updatedBy: role.email,
    });
    g.verifyCode = await sign(g);
    log(role.email, 'edit', g.regId, { before, after: { name: g.name, mobile: g.mobile, dept: g.dept, subjects: g.subjects.map((x) => x.code) }, resent: resend });
    save();
    return { registration: g };
  },
  async adminDelete(s, regId, reason) {
    await wait();
    const role = sup(s);
    const st = load();
    const g = find(regId);
    st.regs = st.regs.filter((x) => x !== g);
    log(role.email, 'delete', regId, { reason });
    save();
    return { deleted: regId };
  },
  async adminReopen(s, regId, reason) {
    await wait();
    const role = sup(s);
    const g = find(regId);
    g.status = 'Re-opened';
    g.updatedAt = new Date().toISOString();
    log(role.email, 'reopen', regId, { reason });
    save();
    return { registration: g };
  },
  async adminResend(s, regId) {
    await wait();
    const role = sup(s);
    log(role.email, 'resend', regId, 'Preview - no e-mail sent');
    save();
    return { emailStatus: 'Preview - no e-mail sent' };
  },
  async adminSettings(s, settings) {
    await wait();
    const role = sup(s);
    load().settings = { open: settings.open, opensAt: settings.opensAt, closesAt: settings.closesAt, announcement: settings.announcement.slice(0, 500), tone: settings.tone };
    log(role.email, 'settings', '', load().settings);
    save();
    return { settings: withOpen(load().settings) };
  },
  async adminRoster(s, rows) {
    await wait();
    const role = sup(s);
    load().roster = rows.filter((r) => /^[OSNR]\d{2}\d+$/.test(r.studentId));
    log(role.email, 'roster', '', `${load().roster.length} students`);
    save();
    return { count: load().roster.length };
  },
  async adminAudit(s) {
    await wait(200);
    sup(s);
    return { entries: load().audit.slice(0, 500) };
  },
};
