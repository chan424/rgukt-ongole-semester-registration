import { describe, expect, it } from 'vitest';
import curriculumJson from '../src/data/curriculum.json';
import {
  ACADEMIC, DEPARTMENTS, applyRosterOverride, codeFromBytes, departmentsFor, engineeringYear, normalizeMobile, normalizeName, parseStudentEmail,
  allSubjectsForDept, departmentsOffering, groupSubjectsByYear, isYearScopedAutoTick, roleFor, subjectIdsMatchingPrior, subjectYearOf,
  subjectsByYearForDept, subjectsFor, sumCredits, validateRegistration, type Curriculum,
} from '../src/shared/core';
import { registrationHtml } from '../src/shared/pdf';

const cur = curriculumJson as Curriculum;

describe('year detection', () => {
  it('maps batches for AY 2026-27', () => {
    expect(ACADEMIC.startYear).toBe(2026);
    expect(parseStudentEmail('o214728@rguktong.ac.in', cur).yearCode).toBe('E4');
    expect(parseStudentEmail('o224728@rguktong.ac.in', cur).yearCode).toBe('E3');
    expect(parseStudentEmail('O234747@RGUKTONG.AC.IN', cur)).toMatchObject({ yearCode: 'E2', id: 'O234747', batchLabel: 'O23', eligible: true, campus: 'Ongole' });
  });
  it('rolls over with the academic year', () => {
    expect(engineeringYear(23, 2027)).toBe(3);
    expect(engineeringYear(21, 2025)).toBe(3);
  });
  it('flags o24 / o25 / earlier graduated batches as not eligible', () => {
    const e1 = parseStudentEmail('o241205@rguktong.ac.in', cur);
    expect(e1.yearCode).toBe('E1');
    expect(e1.eligible).toBe(false);
    expect(parseStudentEmail('o251205@rguktong.ac.in', cur)).toMatchObject({ yearCode: null, eligible: false });
    const o18 = parseStudentEmail('o181205@rguktong.ac.in', cur);
    expect(o18.eligible).toBe(false);
    expect(o18.yearCode).toBe(null);
    expect(o18.reason).toMatch(/completed the B\.Tech programme/);
  });
  it('lets the 2019–2023 intakes register; o19 and o20 default to E4', () => {
    expect(parseStudentEmail('o191205@rguktong.ac.in', cur)).toMatchObject({ ok: true, id: 'O191205', batch: 19, batchLabel: 'O19', yearCode: 'E4', yearNum: 4, eligible: true, campus: 'Ongole' });
    const who = parseStudentEmail('o201205@rguktong.ac.in', cur);
    expect(who).toMatchObject({ ok: true, id: 'O201205', batch: 20, batchLabel: 'O20', yearCode: 'E4', yearNum: 4, yearLabel: '4th Year (E4)', eligible: true, campus: 'Ongole' });
    expect(who.yearOverridden).toBeUndefined();
    expect(parseStudentEmail('o211205@rguktong.ac.in', cur)).toMatchObject({ yearCode: 'E4', eligible: true, batchLabel: 'O21' });
    expect(parseStudentEmail('o221205@rguktong.ac.in', cur)).toMatchObject({ yearCode: 'E3', eligible: true, batchLabel: 'O22' });
    expect(parseStudentEmail('o231205@rguktong.ac.in', cur)).toMatchObject({ yearCode: 'E2', eligible: true, batchLabel: 'O23' });
    expect(parseStudentEmail('s191205@rguktong.ac.in', cur)).toMatchObject({ yearCode: 'E4', eligible: true, campus: 'Srikakulam', batchLabel: 'S19' });
    const asE3 = applyRosterOverride(who, [{ studentId: 'O201205', year: 'E3' }], cur);
    expect(asE3).toMatchObject({ yearCode: 'E3', yearNum: 3, eligible: true, yearOverridden: true });
    const v = validateRegistration(
      { dept: 'CSE', name: 'SAMPLE STUDENT', mobile: '9876543210', subjectIds: [subjectsFor(cur, 'E2', 'CSE')[0].id, subjectsFor(cur, 'E4', 'CSE')[0].id], declaration: true },
      who, cur, { anyYearOfDept: true },
    );
    expect(v.ok).toBe(true);
    expect(v.value!.subjects.map((s) => s.year)).toEqual(['E2', 'E4']);
  });
  it('lets RO-prefixed college emails sign in and register, parsing the batch after RO when possible', () => {
    const ro20 = parseStudentEmail('ro200123@rguktong.ac.in', cur);
    expect(ro20).toMatchObject({ ok: true, id: 'RO200123', batch: 20, batchLabel: 'RO20', yearCode: 'E4', yearNum: 4, eligible: true, campus: '' });
    expect(parseStudentEmail('RO191111@RGUKTONG.AC.IN', cur)).toMatchObject({ id: 'RO191111', batchLabel: 'RO19', yearCode: 'E4', eligible: true });
    expect(parseStudentEmail('ro211111@rguktong.ac.in', cur)).toMatchObject({ id: 'RO211111', yearCode: 'E4', eligible: true, batchLabel: 'RO21' });
    expect(parseStudentEmail('ro221111@rguktong.ac.in', cur)).toMatchObject({ id: 'RO221111', yearCode: 'E3', eligible: true, batchLabel: 'RO22' });
    expect(parseStudentEmail('ro231111@rguktong.ac.in', cur)).toMatchObject({ id: 'RO231111', yearCode: 'E2', eligible: true, batchLabel: 'RO23' });
    // first two digits are not a published year (e.g. RO24 / short id) — still allowed, default E4
    expect(parseStudentEmail('ro241111@rguktong.ac.in', cur)).toMatchObject({ id: 'RO241111', yearCode: 'E4', eligible: true, batchLabel: 'RO24' });
    expect(parseStudentEmail('ro5@rguktong.ac.in', cur)).toMatchObject({ id: 'RO5', batchLabel: 'RO', yearCode: 'E4', eligible: true, batch: 0 });
    const over = applyRosterOverride(ro20, [{ studentId: 'RO200123', year: 'E3' }], cur);
    expect(over).toMatchObject({ yearCode: 'E3', yearOverridden: true, eligible: true, id: 'RO200123' });
    // RK Valley r22… is not an RO id; staff names starting with "ro" stay out
    expect(parseStudentEmail('r221234@rguktong.ac.in', cur)).toMatchObject({ id: 'R221234', campus: 'RK Valley', batchLabel: 'R22', yearCode: 'E3', eligible: true });
    expect(parseStudentEmail('rohit@rguktong.ac.in', cur).ok).toBe(false);
    expect(parseStudentEmail('robert.k@rguktong.ac.in', cur).ok).toBe(false);
    expect(parseStudentEmail('ro200123@gmail.com', cur).ok).toBe(false);
    expect(roleFor('ro200123@rguktong.ac.in').role).toBe('student');
    expect(roleFor('rohit@rguktong.ac.in').role).toBe('rejected');
  });
  it('accepts s/n/r prefixes and rejects non-students', () => {
    expect(parseStudentEmail('s221234@rguktong.ac.in', cur).campus).toBe('Srikakulam');
    expect(parseStudentEmail('ncs@rguktong.ac.in').ok).toBe(false);
    expect(parseStudentEmail('o221234@gmail.com').ok).toBe(false);
    expect(parseStudentEmail('x221234@rguktong.ac.in').ok).toBe(false);
  });
  it('Roster Year overrides the year implied by the ID (detained students)', () => {
    const raw = parseStudentEmail('o211104@rguktong.ac.in', cur);
    expect(raw).toMatchObject({ id: 'O211104', yearCode: 'E4', eligible: true });
    expect(raw.yearOverridden).toBeUndefined();
    const who = applyRosterOverride(raw, [{ studentId: 'O211104', year: 'E3' }], cur);
    expect(who).toMatchObject({ id: 'O211104', yearCode: 'E3', yearNum: 3, yearLabel: '3rd Year (E3)', eligible: true, yearOverridden: true, batchLabel: 'O21' });
    expect(subjectsFor(cur, who.yearCode, 'CSE').length).toBeGreaterThan(0);
    expect(subjectsFor(cur, who.yearCode, 'CSE')[0].id.startsWith('E3-CSE-')).toBe(true);
    // no row, or a year that is not E2-E4, leaves the ID year alone
    expect(applyRosterOverride(raw, [], cur).yearCode).toBe('E4');
    expect(applyRosterOverride(raw, [{ studentId: 'O211104', year: 'E4' }], cur).yearCode).toBe('E4');
    expect(applyRosterOverride(raw, [{ studentId: 'O219999', year: 'E3' }], cur).yearCode).toBe('E4');
    expect(applyRosterOverride(raw, [{ studentId: 'O211104', year: 'E1' }], cur).yearCode).toBe('E4');
    expect(applyRosterOverride(raw, [{ studentId: 'o211104', year: 'e3' }], cur).yearCode).toBe('E3');
  });
});

describe('roles', () => {
  it('super admins', () => {
    for (const u of ['da', 'director', 'ao', 'ncs']) expect(roleFor(`${u}@rguktong.ac.in`).role).toBe('super');
    expect(roleFor('NCS@rguktong.ac.in').role).toBe('super');
  });
  it('HoDs are scoped to their department', () => {
    expect(roleFor('hodcse@rguktong.ac.in')).toMatchObject({ role: 'hod', depts: ['CSE', 'AIML'] });
    expect(roleFor('hodece@rguktong.ac.in').depts).toEqual(['ECE']);
    expect(roleFor('hodce@rguktong.ac.in').depts).toEqual(['CIVIL']);
    expect(roleFor('hodme@rguktong.ac.in').depts).toEqual(['MECH']);
    expect(roleFor('hodeee@rguktong.ac.in').depts).toEqual(['EEE']);
  });
  it('students vs rejected accounts', () => {
    expect(roleFor('o231234@rguktong.ac.in').role).toBe('student');
    expect(roleFor('ro200123@rguktong.ac.in').role).toBe('student');
    expect(roleFor('ravi.k@rguktong.ac.in').role).toBe('rejected');
    expect(roleFor('rohit@rguktong.ac.in').role).toBe('rejected');
    expect(roleFor('outsider@gmail.com').role).toBe('rejected');
    expect(roleFor('ncs@rguktong.ac.in.evil.com').role).toBe('rejected');
  });
});

describe('curriculum', () => {
  it('covers E2-E4 for the five core branches and AIML E2', () => {
    for (const y of ['E2', 'E3', 'E4']) for (const d of ['CSE', 'ECE', 'EEE', 'CIVIL', 'MECH']) expect(subjectsFor(cur, y, d).length).toBeGreaterThan(0);
    expect(departmentsFor(cur, 'E2')).toContain('AIML');
    expect(departmentsFor(cur, 'E3')).not.toContain('AIML');
    expect(subjectsFor(cur, 'E1', 'CSE')).toEqual([]);
  });
  it('matches the totals printed on the sheets', () => {
    expect(sumCredits(subjectsFor(cur, 'E2', 'CSE'))).toBe(19.5);
    expect(sumCredits(subjectsFor(cur, 'E2', 'AIML'))).toBe(22.5);
    expect(sumCredits(subjectsFor(cur, 'E4', 'CSE'))).toBe(17);
    expect(sumCredits(subjectsFor(cur, 'E2', 'CIVIL'))).toBe(23);
    expect(sumCredits(subjectsFor(cur, 'E3', 'CIVIL'))).toBe(20);
    expect(sumCredits(subjectsFor(cur, 'E4', 'CIVIL'))).toBe(16);
  });
  it('EEE E3 lists NCES, Smart Grid and Joy of Computing (8 subjects, 14.5 credits)', () => {
    const eee = subjectsFor(cur, 'E3', 'EEE');
    expect(eee.find((s) => s.id === 'E3-EEE-01')).toMatchObject({ code: '23EE3204', name: 'Elective-1: Power System Operation & Control' });
    expect(eee.find((s) => s.id === 'E3-EEE-02')).toMatchObject({ code: '23EE3205', name: 'Elective-2: Non Conventional Energy Sources', credits: 3, type: 'theory', elective: true });
    expect(eee.find((s) => s.id === 'E3-EEE-03')).toMatchObject({ code: 'NPTEL', name: 'Open Elective-1:The Joy of Computing using Python', credits: 3, nptel: true, elective: true });
    expect(eee.find((s) => s.id === 'E3-EEE-04')).toMatchObject({ name: 'Open Elective: Smart Grid', credits: 3, nptel: true });
    expect(eee.filter((s) => /open elective/i.test(s.name)).length).toBe(2);
    expect(eee.map((s) => s.name).join('|')).not.toMatch(/measurement and instrumentation|industry 4\.0|industrial internet/i);
    for (const s of eee) expect(s.code === 'NPTEL' || s.code.startsWith('23')).toBe(true);
    expect(eee.map((s) => s.id)).toEqual(['E3-EEE-01', 'E3-EEE-02', 'E3-EEE-03', 'E3-EEE-04', 'E3-EEE-05', 'E3-EEE-06', 'E3-EEE-07', 'E3-EEE-08']);
    expect(eee.length).toBe(8);
    expect(sumCredits(eee)).toBe(14.5);
  });
  it('has unique ids, known departments and sane credits', () => {
    const ids = new Set<string>();
    for (const y of Object.keys(cur)) for (const d of Object.keys(cur[y])) {
      expect(DEPARTMENTS.some((x) => x.code === d)).toBe(true);
      for (const s of cur[y][d]) {
        expect(ids.has(s.id)).toBe(false);
        ids.add(s.id);
        expect(s.credits).toBeGreaterThanOrEqual(0);
        expect(s.credits).toBeLessThanOrEqual(6);
        expect(['theory', 'lab', 'project']).toContain(s.type);
        expect(s.code).toBeTruthy();
      }
    }
  });
});

describe('validation', () => {
  const st = parseStudentEmail('o224417@rguktong.ac.in', cur);
  const all = subjectsFor(cur, 'E3', 'CSE').map((s) => s.id);
  const good = { dept: 'CSE', name: ' pothumahanty  harsha vardhan ', mobile: '+91 98765 43210', subjectIds: all, declaration: true };
  it('accepts and normalises a correct form', () => {
    const v = validateRegistration(good, st, cur);
    expect(v.ok).toBe(true);
    expect(v.value).toMatchObject({ name: 'POTHUMAHANTY HARSHA VARDHAN', mobile: '9876543210', totalCredits: 20.5 });
  });
  it('rejects bad fields', () => {
    expect(validateRegistration({ ...good, mobile: '5876543210' }, st, cur).errors.mobile).toBeTruthy();
    expect(validateRegistration({ ...good, mobile: '98765' }, st, cur).errors.mobile).toBeTruthy();
    expect(validateRegistration({ ...good, name: '12' }, st, cur).errors.name).toBeTruthy();
    expect(validateRegistration({ ...good, declaration: false }, st, cur).errors.declaration).toBeTruthy();
    expect(validateRegistration({ ...good, subjectIds: [] }, st, cur).errors.subjects).toBeTruthy();
    expect(validateRegistration({ ...good, dept: 'XYZ' }, st, cur).errors.dept).toBeTruthy();
  });
  it('blocks subjects from another year or department (tampering)', () => {
    const v = validateRegistration({ ...good, subjectIds: [...all, subjectsFor(cur, 'E2', 'CSE')[0].id] }, st, cur);
    expect(v.errors.subjects).toMatch(/not offered/);
    expect(validateRegistration({ ...good, dept: 'AIML' }, st, cur).errors.dept).toMatch(/not yet published/);
  });
  it('blocks ineligible students', () => {
    expect(validateRegistration(good, parseStudentEmail('o241205@rguktong.ac.in', cur), cur).errors.student).toBeTruthy();
  });
  it('normalisers', () => {
    expect(normalizeName("d. o'brien   k")).toBe("D. O'BRIEN K");
    expect(normalizeMobile('09876543210')).toBe('9876543210');
    expect(normalizeMobile('919876543210')).toBe('9876543210');
  });
});


describe('cross-year subjects', () => {
  const st = parseStudentEmail('o224417@rguktong.ac.in', cur); // E3
  it('lists every department that offers subjects in E2–E4, including AIML', () => {
    const depts = departmentsOffering(cur);
    expect(depts).toEqual(expect.arrayContaining(['CSE', 'AIML', 'ECE', 'EEE', 'CIVIL', 'MECH']));
    expect(departmentsFor(cur, 'E3')).not.toContain('AIML');
  });
  it('groups a department’s subjects under E2, E3 and E4', () => {
    const groups = subjectsByYearForDept(cur, 'CSE');
    expect(groups.map((g) => g.year)).toEqual(['E2', 'E3', 'E4']);
    expect(groups.every((g) => g.subjects.length > 0 && g.subjects.every((s) => s.id.startsWith(g.year + '-CSE-')))).toBe(true);
    expect(allSubjectsForDept(cur, 'CSE').length).toBe(groups.reduce((n, g) => n + g.subjects.length, 0));
  });
  it('accepts any active subject of the chosen department from any year', () => {
    const e2 = subjectsFor(cur, 'E2', 'CSE')[0];
    const e3 = subjectsFor(cur, 'E3', 'CSE')[0];
    const e4 = subjectsFor(cur, 'E4', 'CSE')[0];
    const v = validateRegistration(
      { dept: 'CSE', name: 'SAMPLE STUDENT', mobile: '9876543210', subjectIds: [e2.id, e3.id, e4.id], declaration: true },
      st, cur, { anyYearOfDept: true },
    );
    expect(v.ok).toBe(true);
    expect(v.value!.subjects.map((s) => s.year)).toEqual(['E2', 'E3', 'E4']);
    expect(v.value!.subjects.map((s) => s.id)).toEqual([e2.id, e3.id, e4.id]);
  });
  it('lets an E3 student register only E2 AIML subjects when they choose AIML', () => {
    const ids = subjectsFor(cur, 'E2', 'AIML').map((s) => s.id);
    const v = validateRegistration(
      { dept: 'AIML', name: 'SAMPLE STUDENT', mobile: '9876543210', subjectIds: ids, declaration: true },
      st, cur, { anyYearOfDept: true },
    );
    expect(v.ok).toBe(true);
    expect(v.value!.subjects.every((s) => s.year === 'E2')).toBe(true);
  });
  it('still requires at least one subject and rejects other departments or unknown ids', () => {
    const base = { dept: 'CSE', name: 'SAMPLE STUDENT', mobile: '9876543210', declaration: true };
    expect(validateRegistration({ ...base, subjectIds: [] }, st, cur, { anyYearOfDept: true }).errors.subjects).toMatch(/at least one/);
    const ece = subjectsFor(cur, 'E3', 'ECE')[0].id;
    expect(validateRegistration({ ...base, subjectIds: [ece] }, st, cur, { anyYearOfDept: true }).errors.subjects).toMatch(/not offered in this department/);
    expect(validateRegistration({ ...base, subjectIds: ['NO-SUCH-ID'] }, st, cur, { anyYearOfDept: true }).errors.subjects).toMatch(/not offered in this department/);
    // default (old frontend / no flag) still blocks other years
    expect(validateRegistration({ ...base, subjectIds: [subjectsFor(cur, 'E2', 'CSE')[0].id] }, st, cur).errors.subjects).toMatch(/not offered for your year/);
  });
  it('infers the year of old subject rows that have no year field', () => {
    expect(subjectYearOf({ year: 'E2', code: 'X' }, 'E4')).toBe('E2');
    expect(subjectYearOf({ id: 'E4-CSE-01', code: '23CS4201', name: 'Project' }, 'E3')).toBe('E4');
    expect(subjectYearOf({ code: '23CS3201', name: subjectsFor(cur, 'E3', 'CSE').find((s) => s.code === '23CS3201')?.name || 'Cryptography and Network Security' }, 'E4', cur, 'CSE')).toBe('E3');
    expect(subjectYearOf({ code: 'UNKNOWN', name: 'Legacy paper' }, 'E3')).toBe('E3');
    const mixed = groupSubjectsByYear(
      [{ code: 'A', name: 'One', year: 'E4' }, { code: 'B', name: 'Two', id: 'E2-CSE-01' }, { code: 'C', name: 'Three' }],
      'E3',
    );
    expect(mixed.map((g) => g.year)).toEqual(['E2', 'E3', 'E4']);
  });
});

describe('verification + PDF', () => {
  it('codes are stable and well-formed for signed and unsigned bytes', () => {
    const signed = [-1, 5, -128, 127, 0, 33, -33, 64, 99, -100];
    const unsigned = signed.map((b) => (b + 256) % 256);
    expect(codeFromBytes(signed)).toMatch(/^[2-9A-Z]{5}-[2-9A-Z]{5}$/);
    expect(codeFromBytes(signed)).toBe(codeFromBytes(unsigned));
  });
  it('renders the letterhead, table, total, declaration and stamp, escaping input', () => {
    const html = registrationHtml(
      { regId: 'ONG-1', termKey: ACADEMIC.termKey, createdAt: '2026-12-01T05:00:00Z', email: 'o224417@rguktong.ac.in', studentId: 'O224417', name: '<b>X</b>', mobile: '9876543210', year: 'E3', dept: 'CSE',
        subjects: [{ code: '23CS3201', name: 'Cryptography', credits: 4 }], totalCredits: 4, status: 'Registered', verifyCode: 'AAAAA-BBBBB' },
      { logoDataUri: 'data:image/png;base64,AA', qrDataUri: 'data:image/gif;base64,AA', verifyUrl: 'https://x/#/verify/ONG-1?c=AAAAA-BBBBB' },
    );
    expect(html).toContain('RGUKT Ongole, RGUKT-A.P.');
    expect(html).toContain('523225');
    expect(html).toContain('STUDENT REGISTRATION FORM FOR SEM-2, AY 2026-27');
    expect(html).toContain('TOTAL CREDITS REGISTERED');
    expect(html).toContain('YEAR');
    expect(html).toContain('>E3</td>');
    expect(html).toContain('DEAN OFFICE');
    expect(html).toContain('10:30 AM IST');
    expect(html).not.toContain('<b>X</b>');
  });
  it('prints the year of each ticked subject, including mixed years', () => {
    const html = registrationHtml(
      { regId: 'ONG-1', termKey: ACADEMIC.termKey, createdAt: '2026-12-01T05:00:00Z', email: 'o214417@rguktong.ac.in', studentId: 'O214417', name: 'A STUDENT', mobile: '9876543210', year: 'E4', dept: 'CSE',
        subjects: [
          { code: '23CS3201', name: 'Cryptography', credits: 4, year: 'E3' },
          { code: '23CS4201', name: 'Project', credits: 8, year: 'E4' },
        ], totalCredits: 12, status: 'Registered', verifyCode: 'AAAAA-BBBBB' },
      { logoDataUri: 'data:image/png;base64,AA', qrDataUri: 'data:image/gif;base64,AA', verifyUrl: 'https://x/#/verify/ONG-1?c=AAAAA-BBBBB' },
    );
    expect(html).toMatch(/YEAR/);
    expect(html).toContain('>E3</td>');
    expect(html).toContain('>E4</td>');
    expect(html).toContain('Cryptography');
  });
});

describe('year-scoped auto-tick detection', () => {
  it('recognises the old form’s pre-ticked own-year set and ignores mixed or partial picks', () => {
    const e4 = subjectsFor(cur, 'E4', 'EEE').map((s) => s.id);
    expect(e4.length).toBeGreaterThan(0);
    expect(isYearScopedAutoTick(e4, e4)).toBe(true);
    expect(isYearScopedAutoTick([...e4].reverse(), e4)).toBe(true);
    expect(isYearScopedAutoTick(e4.slice(0, -1), e4)).toBe(false);
    const e3 = subjectsFor(cur, 'E3', 'EEE').map((s) => s.id);
    expect(isYearScopedAutoTick([...e4, e3[0]], e4)).toBe(false);
    expect(isYearScopedAutoTick([], e4)).toBe(false);
    expect(isYearScopedAutoTick(e4, [])).toBe(false);
  });
  it('maps a previous registration onto the current list and drops retired codes like 23EEXX46', () => {
    const ids = subjectIdsMatchingPrior(
      [
        { code: '23EE3204', name: 'Elective-1: Power System Operation & Control' },
        { code: '23EEXX46', name: 'Elective-2: Measurement and Instrumentation' },
        { code: '23EG3283', name: 'English Language Communication skills lab-3' },
      ],
      cur,
      'EEE',
    );
    expect(ids).toContain('E3-EEE-01');
    expect(ids).toContain('E3-EEE-05');
    expect(ids).not.toContain('E3-EEE-02'); // now 23EE3205 NCES, not 23EEXX46
    expect(ids.some((id) => id.startsWith('E4-'))).toBe(false); // do not tick E4 22EE4246 Measurements
  });
});

import { cellSafe, regSeq } from '../src/shared/core';
describe('cell safety and numbering', () => {
  it('only college accounts get a role', () => {
    expect(roleFor('someone@gmail.com').role).toBe('rejected');
    expect(parseStudentEmail('o231234@gmail.com').ok).toBe(false);
  });
  it('escapes formulas and parses sequence numbers', () => {
    expect(cellSafe('=1+1')).toBe("'=1+1");
    expect(cellSafe('@SUM(A1)')).toBe("'@SUM(A1)");
    expect(cellSafe('RAVI')).toBe('RAVI');
    expect(cellSafe(5)).toBe(5);
    expect(regSeq('ONG-202627-S2-CSE-E3-0042')).toBe(42);
  });
});
