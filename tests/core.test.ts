import { describe, expect, it } from 'vitest';
import curriculumJson from '../src/data/curriculum.json';
import {
  ACADEMIC, DEPARTMENTS, codeFromBytes, departmentsFor, engineeringYear, normalizeMobile, normalizeName, parseStudentEmail,
  roleFor, subjectsFor, sumCredits, validateRegistration, type Curriculum,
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
  it('flags o24 / o25 / o20 as not eligible', () => {
    const e1 = parseStudentEmail('o241205@rguktong.ac.in', cur);
    expect(e1.yearCode).toBe('E1');
    expect(e1.eligible).toBe(false);
    expect(parseStudentEmail('o251205@rguktong.ac.in', cur)).toMatchObject({ yearCode: null, eligible: false });
    expect(parseStudentEmail('o201205@rguktong.ac.in', cur).eligible).toBe(false);
  });
  it('accepts s/n/r prefixes and rejects non-students', () => {
    expect(parseStudentEmail('s221234@rguktong.ac.in', cur).campus).toBe('Srikakulam');
    expect(parseStudentEmail('ncs@rguktong.ac.in').ok).toBe(false);
    expect(parseStudentEmail('o221234@gmail.com').ok).toBe(false);
    expect(parseStudentEmail('x221234@rguktong.ac.in').ok).toBe(false);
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
    expect(roleFor('ravi.k@rguktong.ac.in').role).toBe('rejected');
    expect(roleFor('dataongole@gmail.com').role).toBe('rejected');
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
    expect(html).toContain('DEAN OFFICE');
    expect(html).toContain('10:30 AM IST');
    expect(html).not.toContain('<b>X</b>');
  });
});

import { cellSafe, parseTestAccounts, regSeq, testLookup } from '../src/shared/core';
describe('test accounts and cell safety', () => {
  const cur = curriculumJson as any;
  it('parses the allow-list strictly and never shadows an admin', () => {
    const acc = parseTestAccounts('{"T@Gmail.com":{"dept":"cse","year":"e2"},"bad":{"dept":"CSE","year":"E2"},"x@y.com":{"dept":"NOPE","year":"E2"},"ncs@rguktong.ac.in":{"dept":"CSE","year":"E2"}}');
    expect(Object.keys(acc)).toEqual(['t@gmail.com']);
    expect(acc['t@gmail.com']).toEqual({ dept: 'CSE', year: 'E2', id: 'TEST-CSE-E2' });
    expect(parseTestAccounts('not json')).toEqual({});
    const look = testLookup(acc);
    expect(roleFor('t@gmail.com', look).role).toBe('student');
    expect(roleFor('t@gmail.com').role).toBe('rejected');
    expect(roleFor('other@gmail.com', look).role).toBe('rejected');
    expect(parseStudentEmail('t@gmail.com', cur, look)).toMatchObject({ id: 'TEST-CSE-E2', yearCode: 'E2', batchLabel: 'O23', isTest: true, lockedDept: 'CSE', eligible: true });
  });
  it('escapes formulas and parses sequence numbers', () => {
    expect(cellSafe('=1+1')).toBe("'=1+1");
    expect(cellSafe('@SUM(A1)')).toBe("'@SUM(A1)");
    expect(cellSafe('RAVI')).toBe('RAVI');
    expect(cellSafe(5)).toBe(5);
    expect(regSeq('ONG-202627-S2-CSE-E3-0042')).toBe(42);
    expect(regSeq('ONG-202627-S2-CSE-E2-T001')).toBe(0);
  });
});
