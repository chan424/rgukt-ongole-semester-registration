/**
 * Shared, dependency-light rules used by BOTH the web app and the Apps Script backend.
 * `npm run build:gs` bundles this file into apps-script/Code.gs, so the server enforces
 * exactly the same year detection, roles and validation that the browser shows.
 */
import qrcode from 'qrcode-generator';

// ---------------------------------------------------------------------------------------------
// Academic calendar. Roll over each year by changing ONLY this constant (and the curriculum).
// engineeringYear = (startYear % 100) - batch - 1   =>  AY 2026-27: o21 -> E4, o22 -> E3, o23 -> E2
// Eligible intakes are 2019–2023 (o19–o23, and the same years with s/n/r prefixes).
// o19 and o20 are past E4; they stay eligible and default to E4 (Roster Year still overrides).
// o24 is E1 and remains out of this registration.
// IDs / emails whose local part is RO + digits (e.g. ro200123@) are also students; batch is the
// two digits after RO when present, otherwise the year defaults to E4.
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
export const CONTACT_EMAIL = `ncs@${DOMAIN}`;
export const SERVICE_NAME = 'RGUKT Ongole Semester Registration';
export const STUDENT_EMAIL_RE = /^(?:[osnr]\d{2}\d+|ro\d+)@rguktong\.ac\.in$/i;
/** 2019–2023 intakes may register in this term; earlier batches and E1 (o24) may not. */
export const ELIGIBLE_BATCHES = [19, 20, 21, 22, 23];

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

export type Role = 'super' | 'hod' | 'student' | 'rejected';
export interface RoleInfo {
  role: Role;
  email: string;
  depts: string[]; // departments this account may see ([] = none, ['*'] = all)
  reason?: string;
}

export function roleFor(rawEmail: string): RoleInfo {
  const email = String(rawEmail || '').trim().toLowerCase();
  if (email.length > 254) return { role: 'rejected', email: '', depts: [], reason: 'Invalid account.' };
  if (SUPER_ADMINS.includes(email)) return { role: 'super', email, depts: ['*'] };
  if (HOD_SCOPE[email]) return { role: 'hod', email, depts: HOD_SCOPE[email].slice() };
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
  /** True when the year comes from the Roster tab (e.g. a detained student registering with a previous year's subjects). */
  yearOverridden?: boolean;
}

export function engineeringYear(batch: number, startYear: number = ACADEMIC.startYear): number {
  return (startYear % 100) - batch - 1;
}

export function parseStudentEmail(rawEmail: string, curriculum?: Curriculum): StudentIdentity {
  const email = String(rawEmail || '').trim().toLowerCase();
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
  const isRo = /^ro/i.test(local);
  const published = curriculum ? Object.keys(curriculum) : ['E2', 'E3', 'E4'];
  let batch = 0;
  let batchKnown = false;
  let campus = '';
  let batchLabel = '';
  if (isRo) {
    const rest = local.slice(2);
    const m = rest.match(/^(\d{2})/);
    batchKnown = !!m;
    batch = m ? parseInt(m[1], 10) : 0;
    batchLabel = batchKnown ? `RO${String(batch).padStart(2, '0')}` : 'RO';
  } else {
    const prefix = local[0];
    batch = parseInt(local.slice(1, 3), 10);
    batchKnown = Number.isFinite(batch);
    campus = CAMPUS_BY_PREFIX[prefix] || '';
    batchLabel = `${prefix.toUpperCase()}${String(batch).padStart(2, '0')}`;
  }
  const yearNum = batchKnown ? engineeringYear(batch) : 0;
  const yearCode = yearNum >= 1 && yearNum <= 4 ? (`E${yearNum}` as YearCode) : null;
  const out: StudentIdentity = {
    ...base,
    ok: true,
    id: local.toUpperCase(),
    campus,
    batch,
    batchLabel,
    yearNum,
    yearCode,
    yearLabel: yearCode ? YEAR_LABEL[yearCode] : yearNum < 1 ? (batchKnown ? 'Pre-University Course (PUC)' : '') : 'Graduated batch',
  };
  const canDefaultE4 = published.includes('E4') && (isRo || (batchKnown && yearNum > 4 && ELIGIBLE_BATCHES.includes(batch)));
  if (yearCode && published.includes(yearCode)) {
    out.eligible = true;
  } else if (canDefaultE4) {
    // Past E4 (o19/o20), or an RO id whose year is not E2–E4 / cannot be parsed.
    out.yearCode = 'E4';
    out.yearNum = 4;
    out.yearLabel = YEAR_LABEL.E4;
    out.eligible = true;
  } else if (!yearCode) {
    out.reason =
      yearNum < 1
        ? `Batch ${out.batchLabel} is in PUC during ${ACADEMIC.ayLabel}. Engineering semester registration opens from E2.`
        : `Batch ${out.batchLabel} has completed the B.Tech programme.`;
  } else {
    out.reason = `Subjects for ${YEAR_LABEL[yearCode]} are not part of this registration (${ACADEMIC.semesterLabel}, ${ACADEMIC.ayLabel}).`;
  }
  return out;
}

/** Optional per-student year from the Roster tab (Student ID, Name, Year, Department).
 *  If Year is E2, E3 or E4, it replaces the year implied by the ID (used for detained students).
 *  Department on the roster is not applied here; the student still chooses their branch on the form. */
export type RosterEntry = { studentId: string; name?: string; year?: string; dept?: string };
export function applyRosterOverride(who: StudentIdentity, roster: RosterEntry[] | undefined, curriculum?: Curriculum): StudentIdentity {
  if (!who.ok || !who.id) return who;
  const row = (roster || []).find((r) => String(r.studentId || '').trim().toUpperCase() === who.id);
  if (!row) return who;
  const year = String(row.year || '').trim().toUpperCase();
  if (!/^E[2-4]$/.test(year)) return who;
  const yearCode = year as YearCode;
  const out: StudentIdentity = {
    ...who,
    yearNum: Number(yearCode[1]),
    yearCode,
    yearLabel: YEAR_LABEL[yearCode],
    yearOverridden: true,
  };
  const published = curriculum ? Object.keys(curriculum) : ['E2', 'E3', 'E4'];
  if (!published.includes(yearCode)) {
    out.eligible = false;
    out.reason = `Subjects for ${YEAR_LABEL[yearCode]} are not part of this registration (${ACADEMIC.semesterLabel}, ${ACADEMIC.ayLabel}).`;
  } else {
    out.eligible = true;
    delete out.reason;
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

export const PUBLISHED_YEARS: YearCode[] = ['E2', 'E3', 'E4'];

export function subjectsFor(c: Curriculum, year: string | null, dept: string): Subject[] {
  if (!year || !dept) return [];
  return (c[year] && c[year][dept]) || [];
}
export function departmentsFor(c: Curriculum, year: string | null): string[] {
  if (!year || !c[year]) return [];
  return DEPARTMENTS.map((d) => d.code).filter((d) => (c[year][d] || []).length > 0);
}
/** Departments that have at least one subject in E2, E3 or E4. */
export function departmentsOffering(c: Curriculum): string[] {
  return DEPARTMENTS.map((d) => d.code).filter((d) => subjectsByYearForDept(c, d).length > 0);
}
/** Active subjects of one department, grouped E2 → E3 → E4. */
export function subjectsByYearForDept(c: Curriculum, dept: string): { year: YearCode; subjects: Subject[] }[] {
  if (!dept) return [];
  return PUBLISHED_YEARS.map((year) => ({ year, subjects: subjectsFor(c, year, dept) })).filter((g) => g.subjects.length > 0);
}
export type YearTaggedSubject = Subject & { year: YearCode };
/** Flat list of a department's active subjects across E2–E4, each tagged with its year. */
export function allSubjectsForDept(c: Curriculum, dept: string): YearTaggedSubject[] {
  return subjectsByYearForDept(c, dept).flatMap((g) => g.subjects.map((s) => ({ ...s, year: g.year })));
}
/** True when `picked` is exactly the old form's auto-tick: every subject of the student's own year, nothing else. */
export function isYearScopedAutoTick(picked: string[], ownYearIds: string[]): boolean {
  if (!ownYearIds.length || picked.length !== ownYearIds.length) return false;
  const set = new Set(picked);
  return ownYearIds.every((id) => set.has(id));
}
/** Map a previous registration's subjects onto the current curriculum. Match by subject id, then by unique code (and name if the code is shared). Dropped codes (e.g. 23EEXX46) are omitted. */
export function subjectIdsMatchingPrior(
  prior: Array<{ id?: string; code?: string; name?: string }>,
  c: Curriculum,
  dept: string,
): string[] {
  const pool = allSubjectsForDept(c, dept);
  const used = new Set<string>();
  const ids: string[] = [];
  for (const p of prior || []) {
    const pid = String(p.id || '');
    let hit = pid ? pool.find((s) => s.id === pid) : undefined;
    if (!hit && p.code) {
      const code = String(p.code).trim();
      const name = String(p.name || '').trim().toLowerCase();
      const byCode = pool.filter((s) => s.code === code);
      if (byCode.length === 1) hit = byCode[0];
      else if (byCode.length > 1 && name) hit = byCode.find((s) => s.name.trim().toLowerCase() === name);
    }
    if (hit && !used.has(hit.id)) { used.add(hit.id); ids.push(hit.id); }
  }
  return ids;
}
/** Year a registered subject belongs to. Old rows have no year field; we then use the registration year. */
export function subjectYearOf(
  s: { year?: string; id?: string; code?: string; name?: string },
  fallbackYear: string,
  c?: Curriculum,
  dept?: string,
): string {
  const y = String(s.year || '').toUpperCase();
  if (/^E[2-4]$/.test(y)) return y;
  const id = String(s.id || '');
  if (/^E[2-4]-/.test(id)) return id.slice(0, 2);
  if (c && dept) {
    for (const year of PUBLISHED_YEARS) {
      if (subjectsFor(c, year, dept).some((x) => x.code === s.code && x.name === s.name)) return year;
    }
  }
  return fallbackYear || '';
}
export function groupSubjectsByYear<T extends { year?: string; id?: string; code?: string; name?: string }>(
  subjects: T[],
  fallbackYear: string,
  c?: Curriculum,
  dept?: string,
): { year: string; subjects: T[] }[] {
  const buckets = new Map<string, T[]>();
  for (const s of subjects) {
    const y = subjectYearOf(s, fallbackYear, c, dept) || fallbackYear || '—';
    const list = buckets.get(y) || [];
    list.push(s);
    buckets.set(y, list);
  }
  const rank = (y: string) => {
    const i = PUBLISHED_YEARS.indexOf(y as YearCode);
    return i < 0 ? 99 : i;
  };
  return [...buckets.entries()].sort((a, b) => rank(a[0]) - rank(b[0])).map(([year, subs]) => ({ year, subjects: subs }));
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
  subjects: YearTaggedSubject[];
  totalCredits: number;
}
export function validateRegistration(
  input: Partial<RegistrationInput>,
  student: StudentIdentity,
  c: Curriculum,
  opts?: { anyYearOfDept?: boolean },
): { ok: boolean; errors: Record<string, string>; value?: CleanRegistration } {
  const errors: Record<string, string> = {};
  const anyYear = !!opts?.anyYearOfDept;
  if (!student.ok || !student.eligible || !student.yearCode) {
    errors.student = student.reason || 'This account is not eligible for semester registration.';
  }
  const dept = String(input.dept || '').toUpperCase().slice(0, 12);
  const all: YearTaggedSubject[] = anyYear
    ? allSubjectsForDept(c, dept)
    : subjectsFor(c, student.yearCode, dept).map((s) => ({ ...s, year: (student.yearCode || 'E2') as YearCode }));
  if (!deptByCode(dept)) errors.dept = 'Please choose your department.';
  else if (!all.length) errors.dept = anyYear ? 'Subjects for this department are not yet published.' : 'Subjects for this year and department are not yet published.';
  const name = normalizeName(String(input.name || '').slice(0, 200));
  if (!name) errors.name = 'Enter your name exactly as printed on your 10th class marks memo.';
  else if (!NAME_RE.test(name) || name.replace(/[^A-Z]/g, '').length < 3)
    errors.name = 'Use letters, spaces, dots and apostrophes only (3-80 characters).';
  const mobile = normalizeMobile(String(input.mobile || '').slice(0, 20));
  if (!MOBILE_RE.test(mobile)) errors.mobile = 'Enter a valid 10-digit Indian mobile number (starts with 6, 7, 8 or 9).';
  const ids = Array.isArray(input.subjectIds) ? Array.from(new Set(input.subjectIds.slice(0, 80).map((x) => String(x).slice(0, 64)))) : [];
  const chosen = all.filter((s) => ids.includes(s.id));
  if (!ids.length) errors.subjects = 'Tick at least one subject you are registering for.';
  else if (!chosen.length || chosen.length !== ids.length) {
    errors.subjects = anyYear
      ? 'One or more selected subjects are not offered in this department.'
      : 'One or more selected subjects are not offered for your year and department.';
  }
  if (input.declaration !== true) errors.declaration = 'Please read the instructions and tick the declaration.';
  const ok = Object.keys(errors).length === 0;
  return ok
    ? { ok, errors, value: { dept, name, mobile, subjects: chosen, totalCredits: sumCredits(chosen) } }
    : { ok, errors };
}

// ---------------------------------------------------------------------------------------------
// Registration ids, verification
// ---------------------------------------------------------------------------------------------
export const formatRegId = (dept: string, year: string, seq: number) =>
  `ONG-${ACADEMIC.ayShort.replace('-', '')}-S${ACADEMIC.semester}-${dept}-${year}-${String(seq).padStart(4, '0')}`;
/** Trailing sequence number of a registration id. */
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
