/**
 * Shared, dependency-light rules used by BOTH the web app and the Apps Script backend.
 * `npm run build:gs` bundles this file into apps-script/Code.gs, so the server enforces
 * exactly the same year detection, roles and validation that the browser shows.
 */
import qrcode from 'qrcode-generator';

// ---------------------------------------------------------------------------------------------
// Academic calendar. Roll over each year by changing ONLY this constant (and the curriculum).
// engineeringYear = (startYear % 100) - batch - 1   =>  AY 2026-27: o21 -> E4, o22 -> E3, o23 -> E2
// ---------------------------------------------------------------------------------------------
export const ACADEMIC = {
  startYear: 2026,
  ayLabel: 'AY 2026-27',
  ayShort: '2026-27',
  semester: 2,
  semesterLabel: 'SEM-2',
  termKey: '2026-27-S2',
} as const;

export const DOMAIN = 'rguktong.ac.in';
export const STUDENT_EMAIL_RE = /^[osnr]\d{2}\d+@rguktong\.ac\.in$/i;

export const CAMPUS_BY_PREFIX: Record<string, string> = {
  o: 'Ongole',
  s: 'Srikakulam',
  n: 'Nuzvid',
  r: 'RK Valley',
};

export type YearCode = 'E1' | 'E2' | 'E3' | 'E4';
export const YEAR_LABEL: Record<YearCode, string> = {
  E1: '1st Year (E1)',
  E2: '2nd Year (E2)',
  E3: '3rd Year (E3)',
  E4: '4th Year (E4)',
};
export const YEAR_ORDINAL: Record<YearCode, string> = { E1: '1st', E2: '2nd', E3: '3rd', E4: '4th' };

export interface Department {
  code: string;
  short: string;
  name: string;
}
export const DEPARTMENTS: Department[] = [
  { code: 'CSE', short: 'CSE', name: 'Computer Science & Engineering' },
  { code: 'AIML', short: 'CSE (AI & ML)', name: 'CSE - Artificial Intelligence & Machine Learning' },
  { code: 'ECE', short: 'ECE', name: 'Electronics & Communication Engineering' },
  { code: 'EEE', short: 'EEE', name: 'Electrical & Electronics Engineering' },
  { code: 'CIVIL', short: 'Civil', name: 'Civil Engineering' },
  { code: 'MECH', short: 'Mechanical', name: 'Mechanical Engineering' },
];
export const deptByCode = (code: string) => DEPARTMENTS.find((d) => d.code === code);

// ---------------------------------------------------------------------------------------------
// Roles (enforced on the server; the browser only uses them to pick the right screen)
// ---------------------------------------------------------------------------------------------
export const SUPER_ADMINS = ['da', 'director', 'ao', 'ncs'].map((u) => `${u}@${DOMAIN}`);
export const HOD_SCOPE: Record<string, string[]> = {
  [`hodcse@${DOMAIN}`]: ['CSE', 'AIML'],
  [`hodece@${DOMAIN}`]: ['ECE'],
  [`hodce@${DOMAIN}`]: ['CIVIL'],
  [`hodme@${DOMAIN}`]: ['MECH'],
  [`hodeee@${DOMAIN}`]: ['EEE'],
};

// ---------------------------------------------------------------------------------------------
// Test accounts (non-college Google accounts allowed to sign in as a student, for testing only).
// The list itself is NOT in the code: the server reads it from the TEST_ACCOUNTS Script Property.
// Keys are either a lower-case e-mail or "sha256:<hex of the lower-case e-mail>".
// ---------------------------------------------------------------------------------------------
export interface TestAccount {
  dept: string;
  year: YearCode;
  id: string; // synthetic student ID, e.g. TEST-CSE-E2
}
export type TestLookup = (email: string) => TestAccount | null;
const TEST_EMAIL_RE = /^[a-z0-9._%+-]{1,64}@[a-z0-9.-]{1,180}\.[a-z]{2,24}$/;
/** Parse + validate the TEST_ACCOUNTS JSON. Anything malformed is dropped (fail closed). */
export function parseTestAccounts(raw: unknown): Record<string, TestAccount> {
  let obj: unknown = raw;
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw || '{}');
    } catch {
      return {};
    }
  }
  const out: Record<string, TestAccount> = {};
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return out;
  for (const [k0, v0] of Object.entries(obj as Record<string, any>).slice(0, 25)) {
    const k = String(k0).trim().toLowerCase();
    if (!(TEST_EMAIL_RE.test(k) || /^sha256:[0-9a-f]{64}$/.test(k))) continue;
    const v = (v0 || {}) as Record<string, unknown>;
    const dept = String(v.dept || '').toUpperCase();
    const year = String(v.year || '').toUpperCase() as YearCode;
    if (!deptByCode(dept) || !YEAR_LABEL[year] || year === 'E1') continue;
    if (k.endsWith('@' + DOMAIN) && (SUPER_ADMINS.includes(k) || HOD_SCOPE[k])) continue; // never shadow an admin
    const id = String(v.id || `TEST-${dept}-${year}`).toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24);
    out[k] = { dept, year, id: id.startsWith('TEST-') ? id : `TEST-${id}`.slice(0, 24) };
  }
  return out;
}
/** Build a lookup; `hash` (lower-case hex SHA-256 of the e-mail) is supplied by the caller. */
export function testLookup(accounts: Record<string, TestAccount>, hash?: (email: string) => string): TestLookup {
  const keys = Object.keys(accounts);
  if (!keys.length) return () => null;
  const hashed = keys.some((k) => k.startsWith('sha256:'));
  return (raw: string) => {
    const email = String(raw || '').trim().toLowerCase();
    if (!email) return null;
    return accounts[email] || (hashed && hash ? accounts['sha256:' + hash(email)] || null : null);
  };
}

export type Role = 'super' | 'hod' | 'student' | 'rejected';
export interface RoleInfo {
  role: Role;
  email: string;
  depts: string[]; // departments this account may see ([] = none, ['*'] = all)
  reason?: string;
}

export function roleFor(rawEmail: string, tests?: TestLookup): RoleInfo {
  const email = String(rawEmail || '').trim().toLowerCase();
  if (email.length > 254) return { role: 'rejected', email: '', depts: [], reason: 'Invalid account.' };
  if (SUPER_ADMINS.includes(email)) return { role: 'super', email, depts: ['*'] };
  if (HOD_SCOPE[email]) return { role: 'hod', email, depts: HOD_SCOPE[email].slice() };
  if (tests && tests(email)) return { role: 'student', email, depts: [] };
  if (!email.endsWith('@' + DOMAIN)) {
    return { role: 'rejected', email, depts: [], reason: `Please sign in with your @${DOMAIN} account.` };
  }
  if (STUDENT_EMAIL_RE.test(email)) return { role: 'student', email, depts: [] };
  return {
    role: 'rejected',
    email,
    depts: [],
    reason:
      'This portal is for students and the Dean / HoD offices. Faculty and staff accounts do not need to register for courses.',
  };
}

export const canSeeDept = (r: RoleInfo, dept: string) =>
  r.role === 'super' || (r.role === 'hod' && r.depts.includes(dept));

// ---------------------------------------------------------------------------------------------
// Student identity from the login email
// ---------------------------------------------------------------------------------------------
export interface StudentIdentity {
  ok: boolean;
  email: string;
  id: string; // e.g. O231234
  campus: string;
  batch: number; // 23 for o23...
  batchLabel: string; // O23
  yearNum: number;
  yearCode: YearCode | null;
  yearLabel: string;
  eligible: boolean;
  reason?: string;
  isTest?: boolean; // allow-listed test account (never a real student)
  lockedDept?: string; // test accounts are pinned to one department
}

export function engineeringYear(batch: number, startYear: number = ACADEMIC.startYear): number {
  return (startYear % 100) - batch - 1;
}

export function parseStudentEmail(rawEmail: string, curriculum?: Curriculum, tests?: TestLookup): StudentIdentity {
  const email = String(rawEmail || '').trim().toLowerCase();
  const t = tests ? tests(email) : null;
  if (t) {
    const yearNum = Number(t.year.slice(1));
    const batch = (ACADEMIC.startYear % 100) - yearNum - 1;
    const published = curriculum ? Object.keys(curriculum) : ['E2', 'E3', 'E4'];
    const ok = published.includes(t.year);
    return {
      ok: true, email, id: t.id, campus: 'Ongole', batch, batchLabel: `O${String(batch).padStart(2, '0')}`, yearNum,
      yearCode: t.year, yearLabel: YEAR_LABEL[t.year], eligible: ok, isTest: true, lockedDept: t.dept,
      ...(ok ? {} : { reason: `Subjects for ${YEAR_LABEL[t.year]} are not part of this registration.` }),
    };
  }
  const base: StudentIdentity = {
    ok: false,
    email,
    id: '',
    campus: '',
    batch: 0,
    batchLabel: '',
    yearNum: 0,
    yearCode: null,
    yearLabel: '',
    eligible: false,
  };
  if (!STUDENT_EMAIL_RE.test(email)) return { ...base, reason: 'Not a student ID email.' };
  const local = email.split('@')[0];
  const prefix = local[0];
  const batch = parseInt(local.slice(1, 3), 10);
  const yearNum = engineeringYear(batch);
  const yearCode = yearNum >= 1 && yearNum <= 4 ? (`E${yearNum}` as YearCode) : null;
  const id = local.toUpperCase();
  const out: StudentIdentity = {
    ...base,
    ok: true,
    id,
    campus: CAMPUS_BY_PREFIX[prefix] || '',
    batch,
    batchLabel: `${prefix.toUpperCase()}${String(batch).padStart(2, '0')}`,
    yearNum,
    yearCode,
    yearLabel: yearCode ? YEAR_LABEL[yearCode] : yearNum < 1 ? 'Pre-University Course (PUC)' : 'Graduated batch',
  };
  const published = curriculum ? Object.keys(curriculum) : ['E2', 'E3', 'E4'];
  if (!yearCode) {
    out.reason =
      yearNum < 1
        ? `Batch ${out.batchLabel} is in PUC during ${ACADEMIC.ayLabel}. Engineering semester registration opens from E2.`
        : `Batch ${out.batchLabel} has completed the B.Tech programme.`;
  } else if (!published.includes(yearCode)) {
    out.reason = `Subjects for ${YEAR_LABEL[yearCode]} are not part of this registration (${ACADEMIC.semesterLabel}, ${ACADEMIC.ayLabel}).`;
  } else {
    out.eligible = true;
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Curriculum
// ---------------------------------------------------------------------------------------------
export type SubjectType = 'theory' | 'lab' | 'project';
export interface Subject {
  id: string;
  code: string;
  name: string;
  credits: number;
  type: SubjectType;
  offeredBy?: string;
  nptel?: boolean;
  elective?: boolean;
}
export type Curriculum = Record<string, Record<string, Subject[]>>;

export function subjectsFor(c: Curriculum, year: string | null, dept: string): Subject[] {
  if (!year || !dept) return [];
  return (c[year] && c[year][dept]) || [];
}
export function departmentsFor(c: Curriculum, year: string | null): string[] {
  if (!year || !c[year]) return [];
  return DEPARTMENTS.map((d) => d.code).filter((d) => (c[year][d] || []).length > 0);
}
export const sumCredits = (subs: { credits: number }[]) =>
  Math.round(subs.reduce((a, s) => a + (Number(s.credits) || 0), 0) * 10) / 10;

// ---------------------------------------------------------------------------------------------
// Validation (same rules client + server)
// ---------------------------------------------------------------------------------------------
export const normalizeName = (s: string) =>
  String(s || '')
    .toUpperCase()
    .replace(/[^A-Z .']/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s*\.\s*/g, '. ')
    .replace(/\s+/g, ' ')
    .trim();
export const NAME_RE = /^[A-Z][A-Z .']{1,79}$/;
export const normalizeMobile = (s: string) => {
  let d = String(s || '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return d;
};
export const MOBILE_RE = /^[6-9]\d{9}$/;

export interface RegistrationInput {
  dept: string;
  name: string;
  mobile: string;
  subjectIds: string[];
  declaration: boolean;
}
export interface CleanRegistration {
  dept: string;
  name: string;
  mobile: string;
  subjects: Subject[];
  totalCredits: number;
}
export function validateRegistration(
  input: Partial<RegistrationInput>,
  student: StudentIdentity,
  c: Curriculum,
): { ok: boolean; errors: Record<string, string>; value?: CleanRegistration } {
  const errors: Record<string, string> = {};
  if (!student.ok || !student.eligible || !student.yearCode) {
    errors.student = student.reason || 'This account is not eligible for semester registration.';
  }
  const dept = String(input.dept || '').toUpperCase().slice(0, 12);
  const all = subjectsFor(c, student.yearCode, dept);
  if (!deptByCode(dept)) errors.dept = 'Please choose your department.';
  else if (student.lockedDept && dept !== student.lockedDept)
    errors.dept = `This test account can only register for ${deptByCode(student.lockedDept)?.short || student.lockedDept}.`;
  else if (!all.length) errors.dept = 'Subjects for this year and department are not yet published.';
  const name = normalizeName(String(input.name || '').slice(0, 200));
  if (!name) errors.name = 'Enter your name exactly as printed on your 10th class marks memo.';
  else if (!NAME_RE.test(name) || name.replace(/[^A-Z]/g, '').length < 3)
    errors.name = 'Use letters, spaces, dots and apostrophes only (3-80 characters).';
  const mobile = normalizeMobile(String(input.mobile || '').slice(0, 20));
  if (!MOBILE_RE.test(mobile)) errors.mobile = 'Enter a valid 10-digit Indian mobile number (starts with 6, 7, 8 or 9).';
  const ids = Array.isArray(input.subjectIds) ? Array.from(new Set(input.subjectIds.slice(0, 80).map((x) => String(x).slice(0, 64)))) : [];
  const chosen = all.filter((s) => ids.includes(s.id));
  if (!chosen.length) errors.subjects = 'Tick the subjects you are registering for.';
  else if (chosen.length !== ids.length) errors.subjects = 'One or more selected subjects are not offered for your year and department.';
  if (input.declaration !== true) errors.declaration = 'Please read the instructions and tick the declaration.';
  const ok = Object.keys(errors).length === 0;
  return ok
    ? { ok, errors, value: { dept, name, mobile, subjects: chosen, totalCredits: sumCredits(chosen) } }
    : { ok, errors };
}

// ---------------------------------------------------------------------------------------------
// Registration ids, verification
// ---------------------------------------------------------------------------------------------
/** seq: a number for real students (0001...), or a string such as "T001" for test records. */
export const formatRegId = (dept: string, year: string, seq: number | string) =>
  `ONG-${ACADEMIC.ayShort.replace('-', '')}-S${ACADEMIC.semester}-${dept}-${year}-${typeof seq === 'number' ? String(seq).padStart(4, '0') : seq}`;
/** Trailing sequence number of a real registration id (test ids return 0). */
export const regSeq = (regId: string) => {
  const m = /-(\d{4,})$/.exec(String(regId || ''));
  return m ? parseInt(m[1], 10) : 0;
};
/** Prefix a spreadsheet cell so text is never evaluated as a formula (Sheets / Excel / CSV). */
export const cellSafe = (v: unknown) => {
  if (typeof v !== 'string') return v;
  return /^[=+\-@\t\r]/.test(v) ? "'" + v : v;
};
export const verifyPayload = (r: { regId: string; email: string; totalCredits: number; subjectCodes: string }) =>
  [r.regId, r.email.toLowerCase(), r.totalCredits, r.subjectCodes].join('|');
/** Turn raw HMAC bytes (signed ints from Apps Script or Uint8 from WebCrypto) into a 10-char code. */
export function codeFromBytes(bytes: ArrayLike<number>): string {
  const A = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let out = '';
  for (let i = 0; i < 10; i++) out += A[((bytes[i] % 256) + 256) % 32];
  return out.slice(0, 5) + '-' + out.slice(5);
}

export function qrDataUri(text: string, cell = 3): string {
  const q = qrcode(0, 'M');
  q.addData(text);
  q.make();
  return q.createDataURL(cell, 2);
}

// ---------------------------------------------------------------------------------------------
// Official instructions (from the RGUKT registration form) - used in the app and the PDF
// ---------------------------------------------------------------------------------------------
export const INSTRUCTIONS = [
  'Making the attendance in all the sessions is mandatory and having 75% of attendance is mandatory to write EST examinations.',
  'You are permitted only for the registered courses.',
  'Every student should be aware of all the academic guidelines and have a quick note of periodic changes being made in it.',
  'It is mandatory to get minimum marks (in between 40 to 50) to get pass grade in any of the examinations. For complete information, you may refer the grading procedure as per the academic regulations applicable.',
  'Students are responsible to inform their parents, about attendance requirement (75% of Attendance) to appear for EST exams.',
];
export const HARD_COPY_NOTE =
  'The hard copy of the SEMESTER registration form should be submitted to Office of Head of the Department.';
export const DECLARATION =
  'I have read the above mentioned guidelines and declare that I obey the institute guidelines, failing which I am liable to any action to be taken on me.';

export const LETTERHEAD = {
  university: 'Rajiv Gandhi University of Knowledge Technologies',
  act: '(A.P. Government Act 18 of 2008)',
  campus: 'RGUKT Ongole, RGUKT-A.P.',
  address: 'Santhanuthalapadu (V&M), Prakasam District, Andhra Pradesh - 523225',
  web: 'www.rguktong.ac.in',
};
