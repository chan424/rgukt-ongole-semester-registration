/**
 * Runs the generated apps-script/Code.gs inside a sandbox with in-memory fakes of the Apps Script
 * services, so server-side auth, roles, duplicate prevention, scoping and validation are tested
 * end-to-end without Google.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash, createHmac, randomUUID } from 'node:crypto';
import vm from 'node:vm';

const CLIENT = 'test-client.apps.googleusercontent.com';
const code = readFileSync(new URL('../apps-script/Code.gs', import.meta.url), 'utf8');

function makeEnv() {
  const props: Record<string, string> = { GOOGLE_CLIENT_ID: CLIENT };
  const cache = new Map<string, string>();
  const sent: any[] = [];
  const sheets = new Map<string, any[][]>();
  const files = new Map<string, any>();
  let id = 0;
  const sheetObj = (name: string) => {
    const data = () => sheets.get(name)!;
    const s: any = {
      getName: () => name,
      getLastRow: () => data().length,
      getLastColumn: () => Math.max(1, ...data().map((r) => r.length)),
      appendRow: (r: any[]) => data().push([...r]),
      deleteRow: (n: number) => data().splice(n - 1, 1),
      setFrozenRows: () => s,
      getRange: (a: any, c = 1, nr = 1, nc = 1) => {
        const rg: any = {
          getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => (data()[a - 1 + i] || [])[c - 1 + j] ?? '')),
          setValues: (v: any[][]) => { v.forEach((row, i) => { const r = (data()[a - 1 + i] ||= []); row.forEach((x, j) => (r[c - 1 + j] = x)); }); return rg; },
          clearContent: () => { for (let i = 0; i < nr; i++) if (data()[a - 1 + i]) data()[a - 1 + i] = []; return rg; },
          setFontWeight: () => rg, setBackground: () => rg, setFontColor: () => rg, setNumberFormat: () => rg,
        };
        return rg;
      },
    };
    return s;
  };
  const ss: any = {
    getId: () => 'SS1', getUrl: () => 'https://sheet', setSpreadsheetTimeZone: () => {},
    getSheetByName: (n: string) => (sheets.has(n) ? sheetObj(n) : null),
    insertSheet: (n: string) => { sheets.set(n, []); return sheetObj(n); },
    getSheets: () => [...sheets.keys()].map(sheetObj), deleteSheet: () => {},
  };
  const folder = (name: string): any => {
    const kids = new Map<string, any>();
    const f: any = {
      getId: () => 'F-' + name, getUrl: () => 'https://drive/' + name,
      getFoldersByName: (n: string) => { const k = kids.get(n); return { hasNext: () => !!k, next: () => k }; },
      createFolder: (n: string) => { const k = folder(n); kids.set(n, k); return k; },
      createFile: (blob: any) => { const fid = 'file' + ++id; files.set(fid, { blob, trashed: false }); return { getId: () => fid, getUrl: () => 'https://drive/' + fid }; },
    };
    return f;
  };
  const root = folder('root');
  const blob = (bytes: number[], nm = 'x') => { const b: any = { name: nm, getBytes: () => bytes, setName: (n: string) => { b.name = n; return b; }, getName: () => b.name }; return b; };
  const tokens: Record<string, any> = {};
  const ctx: any = {
    console: { log: () => {}, error: () => {}, warn: () => {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k: string) => (k in props ? props[k] : null), setProperty: (k: string, v: string) => (props[k] = v), deleteProperty: (k: string) => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: (k: string) => cache.get(k) ?? null, put: (k: string, v: string) => cache.set(k, v), remove: (k: string) => cache.delete(k) }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    UrlFetchApp: {
      fetch: (url: string) => {
        const t = decodeURIComponent(url.split('id_token=')[1]);
        const p = tokens[t];
        return { getResponseCode: () => (p ? 200 : 400), getContentText: () => JSON.stringify(p || {}) };
      },
    },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'sha256' },
      Charset: { UTF_8: 'utf8' },
      computeDigest: (_: string, s: string) => [...createHash('sha256').update(s).digest()].map((b) => (b > 127 ? b - 256 : b)),
      computeHmacSha256Signature: (v: string, k: string) => [...createHmac('sha256', k).update(v).digest()].map((b) => (b > 127 ? b - 256 : b)),
      base64Encode: (b: number[]) => Buffer.from(b.map((x) => (x + 256) % 256)).toString('base64'),
      getUuid: () => randomUUID(),
      formatDate: () => '01 Dec 2026, 10:00 AM',
      zip: (bs: any[]) => blob([bs.length]),
    },
    HtmlService: { createHtmlOutput: (html: string) => ({ getAs: () => blob([...Buffer.from(html.slice(0, 64))]) }) },
    MimeType: { PDF: 'application/pdf' },
    DriveApp: {
      getFolderById: () => root, getFoldersByName: () => ({ hasNext: () => true, next: () => root }), createFolder: () => root,
      getFileById: (fid: string) => { const f = files.get(fid); if (!f) throw new Error('no file'); return { getBlob: () => f.blob, setTrashed: (t: boolean) => (f.trashed = t), moveTo: () => {} }; },
    },
    SpreadsheetApp: { openById: () => ss, create: () => ss, flush: () => {} },
    MailApp: { getRemainingDailyQuota: () => 100, sendEmail: (o: any) => sent.push(o) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (s: string) => ({ setMimeType: () => JSON.parse(s) }) },
    ScriptApp: { getProjectTriggers: () => [], newTrigger: () => ({ timeBased: () => ({ everyMinutes: () => ({ create: () => {} }) }) }) },
  };
  // setup() moves the spreadsheet file into the root folder
  ctx.DriveApp.getFileById = ((orig) => (fid: string) => (fid === 'SS1' ? { moveTo: () => {} } : orig(fid)))(ctx.DriveApp.getFileById);
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  ctx.setup();
  const login = (email: string, extra: Record<string, unknown> = {}) => {
    const t = 'tok-' + email + JSON.stringify(extra);
    tokens[t] = { aud: CLIENT, iss: 'https://accounts.google.com', email, email_verified: 'true', hd: 'rguktong.ac.in', exp: String(Math.floor(Date.now() / 1000) + 3000), ...extra };
    return t;
  };
  const post = (body: any) => ctx.doPost({ postData: { contents: JSON.stringify(body) } });
  return { ctx, props, sheets, sent, files, cache, login, post };
}

const cur = JSON.parse(readFileSync(new URL('../src/data/curriculum.json', import.meta.url), 'utf8'));
const e3cse = cur.E3.CSE.map((s: any) => s.id);
const form = { dept: 'CSE', name: 'sample student', mobile: '9876543210', subjectIds: e3cse, declaration: true };

describe('Apps Script backend (Code.gs)', () => {
  let env: ReturnType<typeof makeEnv>;
  beforeEach(() => (env = makeEnv()));

  it('setup() creates the tabs, seeds the curriculum and a verify secret', () => {
    for (const t of ['Registrations', 'Curriculum', 'Settings', 'Audit', 'Roster']) expect(env.sheets.has(t)).toBe(true);
    expect(env.sheets.get('Curriculum')!.length).toBeGreaterThan(100);
    expect(env.props.VERIFY_SECRET.length).toBeGreaterThan(30);
    expect(env.sheets.get('Registrations')![0].slice(0, 12)).toEqual(['Registration ID', 'Timestamp', 'Email', 'Student ID', 'Name', 'Mobile', 'Year', 'Department', 'Semester', 'Subject Codes', 'Total Credits', 'Status']);
    const eee = env.sheets.get('Curriculum')!.filter((r) => r[0] === 'E3' && r[1] === 'EEE');
    expect(eee.find((r) => r[2] === 'E3-EEE-02')![3]).toBe('23EE3205');
    const joy = eee.find((r) => r[2] === 'E3-EEE-03')!;
    expect(joy[3]).toBe('NPTEL');
    expect(joy[4]).toMatch(/Joy of Computing/);
    expect(String(joy[10])).not.toMatch(/false/i);
  });

  it('public config works without a token; private actions need a valid Google token', () => {
    expect(env.post({ action: 'config' }).data.curriculum.E2.CSE.length).toBe(8);
    expect(env.post({ action: 'config' }).data.features).toEqual({ crossYearSubjects: true });
    expect(env.post({ action: 'me' })).toMatchObject({ ok: false, code: 'AUTH' });
    expect(env.post({ action: 'me', idToken: 'forged' })).toMatchObject({ ok: false, code: 'AUTH' });
    expect(env.post({ action: 'me', idToken: env.login('o224417@rguktong.ac.in', { aud: 'other-app' }) })).toMatchObject({ ok: false, code: 'AUTH' });
    expect(env.post({ action: 'me', idToken: env.login('o224417@rguktong.ac.in', { hd: undefined }) })).toMatchObject({ ok: false, code: 'FORBIDDEN' });
    expect(env.post({ action: 'me', idToken: env.login('o224417@rguktong.ac.in', { email_verified: 'false' }) })).toMatchObject({ ok: false, code: 'AUTH' });
  });

  it('ignores an unversioned config cache written by an older deployment and still advertises features', () => {
    env.cache.set('config', JSON.stringify({ term: { termKey: 'STALE' }, settings: {}, curriculum: {} }));
    env.cache.set('curriculum', JSON.stringify({}));
    const cfg = env.post({ action: 'config' }).data;
    expect(cfg.features).toEqual({ crossYearSubjects: true });
    expect(cfg.term.termKey).toBe('2026-27-S2');
    expect(cfg.curriculum.E2.CSE.length).toBe(8);
    expect(env.cache.has('config')).toBe(true); // leftover from the old deployment, unused
    expect(env.cache.has('config:v3')).toBe(true);
    const ping = env.ctx.doGet({});
    expect(ping).toMatchObject({ ok: true, service: 'rgukt-ongole-semester-registration', term: '2026-27-S2', features: { crossYearSubjects: true } });
  });

  it('registers a student once, writes the sheet row, stores the PDF and e-mails it', () => {
    const tok = env.login('o224417@rguktong.ac.in');
    const me = env.post({ action: 'me', idToken: tok });
    expect(me.data).toMatchObject({ role: 'student', identity: { yearCode: 'E3', id: 'O224417' }, registration: null });
    const r = env.post({ action: 'register', idToken: tok, registration: form });
    expect(r.ok).toBe(true);
    expect(r.data.registration).toMatchObject({ regId: 'ONG-202627-S2-CSE-E3-0001', name: 'SAMPLE STUDENT', totalCredits: 20.5, status: 'Registered' });
    expect(r.data.pdfBase64).toBeTruthy();
    const row = env.sheets.get('Registrations')![1];
    expect(row[2]).toBe('o224417@rguktong.ac.in');
    expect(row[8]).toBe('2026-27-S2');
    expect(env.sent).toHaveLength(1);
    expect(env.sent[0].to).toBe('o224417@rguktong.ac.in');
    expect(env.sent[0].attachments).toHaveLength(1);
    expect(env.post({ action: 'register', idToken: tok, registration: form })).toMatchObject({ ok: false, code: 'DUPLICATE' });
    expect(env.post({ action: 'myPdf', idToken: tok }).data.pdfBase64).toBeTruthy();
  });

  it('validates on the server and rejects tampered subjects', () => {
    const tok = env.login('o224417@rguktong.ac.in');
    const bad = env.post({ action: 'register', idToken: tok, registration: { ...form, mobile: '123', subjectIds: [...e3cse, cur.E3.ECE[0].id] } });
    expect(bad).toMatchObject({ ok: false, code: 'INVALID' });
    expect(Object.keys(bad.fields)).toEqual(expect.arrayContaining(['mobile', 'subjects']));
  });

  it('accepts subjects from any year of the chosen department and records each subject year', () => {
    const tok = env.login('o224418@rguktong.ac.in');
    const ids = [cur.E2.CSE[0].id, cur.E3.CSE[0].id, cur.E4.CSE[0].id];
    const r = env.post({ action: 'register', idToken: tok, registration: { ...form, subjectIds: ids } });
    expect(r.ok).toBe(true);
    expect(r.data.registration.year).toBe('E3'); // identity year, not a subject year
    expect(r.data.registration.regId).toMatch(/-CSE-E3-/);
    expect(r.data.registration.subjects.map((s: any) => s.year)).toEqual(['E2', 'E3', 'E4']);
    const cfg = env.post({ action: 'config' }).data;
    expect(cfg.features).toEqual({ crossYearSubjects: true });
    const pdf = env.ctx.registrationHtml ? null : r.data.pdfBase64;
    expect(pdf || r.data.pdfBase64).toBeTruthy();
  });

  it('enforces roles: faculty rejected, students cannot use admin actions, o24 not eligible', () => {
    expect(env.post({ action: 'me', idToken: env.login('ravi.k@rguktong.ac.in') })).toMatchObject({ ok: false, code: 'FORBIDDEN' });
    const st = env.login('o231042@rguktong.ac.in');
    expect(env.post({ action: 'adminData', idToken: st })).toMatchObject({ ok: false, code: 'FORBIDDEN' });
    expect(env.post({ action: 'adminSettings', idToken: env.login('hodcse@rguktong.ac.in'), settings: { open: false } })).toMatchObject({ ok: false, code: 'FORBIDDEN' });
    const e1 = env.post({ action: 'register', idToken: env.login('o241205@rguktong.ac.in'), registration: form });
    expect(e1).toMatchObject({ ok: false, code: 'INVALID' });
  });

  it('lets an o20 student sign in and register, defaulting to E4, and honours a Roster year', () => {
    const email = 'o201111@rguktong.ac.in';
    const me = env.post({ action: 'me', idToken: env.login(email) }).data;
    expect(me.identity).toMatchObject({ id: 'O201111', yearCode: 'E4', eligible: true, batchLabel: 'O20' });
    expect(me.identity.yearOverridden).toBeUndefined();
    const r = env.post({ action: 'register', idToken: env.login(email), registration: { ...form, subjectIds: [cur.E2.CSE[0].id, cur.E4.CSE[0].id] } });
    expect(r.ok).toBe(true);
    expect(r.data.registration).toMatchObject({ studentId: 'O201111', year: 'E4', dept: 'CSE' });
    expect(r.data.registration.regId).toMatch(/-CSE-E4-/);
    expect(r.data.registration.subjects.map((s: any) => s.year)).toEqual(['E2', 'E4']);
    env.sheets.get('Roster')!.push(['O202222', '', 'E3', '']);
    const over = env.post({ action: 'me', idToken: env.login('o202222@rguktong.ac.in') }).data;
    expect(over.identity).toMatchObject({ id: 'O202222', yearCode: 'E3', yearOverridden: true, eligible: true });
    const r2 = env.post({ action: 'register', idToken: env.login('o202222@rguktong.ac.in'), registration: form });
    expect(r2.ok).toBe(true);
    expect(r2.data.registration).toMatchObject({ year: 'E3', studentId: 'O202222' });
    expect(r2.data.registration.regId).toMatch(/-CSE-E3-/);
  });

  it('lets o19 and RO-prefixed students sign in and register', () => {
    const o19 = env.post({ action: 'me', idToken: env.login('o191111@rguktong.ac.in') }).data;
    expect(o19.identity).toMatchObject({ id: 'O191111', yearCode: 'E4', eligible: true, batchLabel: 'O19' });
    const r19 = env.post({ action: 'register', idToken: env.login('o191111@rguktong.ac.in'), registration: { ...form, subjectIds: [cur.E3.CSE[0].id] } });
    expect(r19.ok).toBe(true);
    expect(r19.data.registration).toMatchObject({ studentId: 'O191111', year: 'E4' });
    expect(r19.data.registration.regId).toMatch(/-CSE-E4-/);
    const roMe = env.post({ action: 'me', idToken: env.login('ro200123@rguktong.ac.in') }).data;
    expect(roMe.role).toBe('student');
    expect(roMe.identity).toMatchObject({ id: 'RO200123', yearCode: 'E4', eligible: true, batchLabel: 'RO20' });
    const roReg = env.post({ action: 'register', idToken: env.login('ro200123@rguktong.ac.in'), registration: { ...form, subjectIds: [cur.E2.CSE[0].id, cur.E4.CSE[0].id] } });
    expect(roReg.ok).toBe(true);
    expect(roReg.data.registration).toMatchObject({ studentId: 'RO200123', year: 'E4' });
    expect(roReg.data.registration.regId).toMatch(/-CSE-E4-/);
    expect(roReg.data.registration.subjects.map((s: any) => s.year)).toEqual(['E2', 'E4']);
    expect(env.post({ action: 'me', idToken: env.login('rohit@rguktong.ac.in') })).toMatchObject({ ok: false, code: 'FORBIDDEN' });
  });

  it('scopes HoD dashboards to their department; super admin sees all and can edit/re-open', () => {
    env.post({ action: 'register', idToken: env.login('o224417@rguktong.ac.in'), registration: form });
    env.post({ action: 'register', idToken: env.login('o221111@rguktong.ac.in'), registration: { ...form, dept: 'ECE', subjectIds: cur.E3.ECE.map((s: any) => s.id) } });
    const hod = env.login('hodcse@rguktong.ac.in');
    expect(env.post({ action: 'adminData', idToken: hod }).data.regs.map((r: any) => r.dept)).toEqual(['CSE']);
    const ece = env.post({ action: 'adminData', idToken: env.login('ao@rguktong.ac.in') }).data.regs.find((r: any) => r.dept === 'ECE');
    expect(env.post({ action: 'adminPdf', idToken: hod, regId: ece.regId })).toMatchObject({ ok: false, code: 'FORBIDDEN' });
    const sup = env.login('director@rguktong.ac.in');
    const all = env.post({ action: 'adminData', idToken: sup }).data.regs;
    expect(all).toHaveLength(2);
    const upd = env.post({ action: 'adminUpdate', idToken: sup, regId: ece.regId, patch: { name: 'corrected name', subjectIds: cur.E3.ECE.slice(0, 3).map((s: any) => s.id) }, resend: false });
    expect(upd.data.registration).toMatchObject({ name: 'CORRECTED NAME', totalCredits: 9 });
    expect(env.sheets.get('Audit')!.length).toBe(2);
    env.post({ action: 'adminReopen', idToken: sup, regId: ece.regId, reason: 'branch change' });
    const afterOpen = env.post({ action: 'me', idToken: env.login('o221111@rguktong.ac.in') }).data;
    expect(afterOpen.registration).toBeFalsy();
    expect(afterOpen.priorRegistration).toMatchObject({ regId: ece.regId, status: 'Re-opened', dept: 'ECE' });
    const again = env.post({ action: 'register', idToken: env.login('o221111@rguktong.ac.in'), registration: { ...form, dept: 'ECE', subjectIds: cur.E3.ECE.map((s: any) => s.id) } });
    expect(again.ok).toBe(true);
    expect(again.data.registration.regId).not.toBe(ece.regId);
    const afterNew = env.post({ action: 'me', idToken: env.login('o221111@rguktong.ac.in') }).data;
    expect(afterNew.registration.regId).toBe(again.data.registration.regId);
    expect(afterNew.priorRegistration).toBeFalsy();
  });

  it('returns a re-opened EEE registration as priorRegistration so the form can prefill and drop 23EEXX46', () => {
    const first = env.post({
      action: 'register',
      idToken: env.login('o210888@rguktong.ac.in'),
      registration: { ...form, dept: 'EEE', subjectIds: ['E3-EEE-01', 'E3-EEE-05', 'E3-EEE-06'] },
    });
    expect(first.ok).toBe(true);
    const row = env.sheets.get('Registrations')!.find((r) => r[0] === first.data.registration.regId)!;
    const subjects = [
      { code: '23EE3204', name: 'Elective-1: Power System Operation & Control', credits: 3 },
      { code: '23EEXX46', name: 'Elective-2: Measurement and Instrumentation', credits: 3 },
      { code: '23EG3283', name: 'English Language Communication skills lab-3', credits: 1.5 },
    ];
    row[9] = subjects.map((s) => s.code).join(', ');
    row[13] = JSON.stringify(subjects);
    env.post({ action: 'adminReopen', idToken: env.login('director@rguktong.ac.in'), regId: first.data.registration.regId, reason: 'EEE curriculum update' });
    const me = env.post({ action: 'me', idToken: env.login('o210888@rguktong.ac.in') }).data;
    expect(me.registration).toBeFalsy();
    expect(me.priorRegistration).toMatchObject({ regId: first.data.registration.regId, status: 'Re-opened', dept: 'EEE' });
    expect(me.priorRegistration.subjects.map((s: any) => s.code)).toEqual(['23EE3204', '23EEXX46', '23EG3283']);
    const resub = env.post({
      action: 'register',
      idToken: env.login('o210888@rguktong.ac.in'),
      registration: { ...form, dept: 'EEE', name: me.priorRegistration.name, mobile: me.priorRegistration.mobile, subjectIds: ['E3-EEE-01', 'E3-EEE-05', 'E3-EEE-06'] },
    });
    expect(resub.ok).toBe(true);
    expect(resub.data.registration.regId).not.toBe(first.data.registration.regId);
    expect(resub.data.registration.subjects.map((s: any) => s.code)).toEqual(['23EE3204', '23EG3283', '23EE3292']);
    expect(resub.data.registration.subjects.map((s: any) => s.code)).not.toContain('23EEXX46');
    expect(env.sheets.get('Registrations')!.filter((r) => String(r[2]).toLowerCase() === 'o210888@rguktong.ac.in').map((r) => r[11])).toEqual(['Re-opened', 'Registered']);
  });

  it('verify endpoint needs the matching code and the window can be closed', () => {
    const r = env.post({ action: 'register', idToken: env.login('o224417@rguktong.ac.in'), registration: form }).data.registration;
    expect(env.post({ action: 'verify', regId: r.regId, code: r.verifyCode }).data).toMatchObject({ valid: true, studentId: 'O224417' });
    expect(env.post({ action: 'verify', regId: r.regId, code: 'WRONG-CODE0' }).data).toEqual({ valid: false });
    env.post({ action: 'adminSettings', idToken: env.login('ncs@rguktong.ac.in'), settings: { open: false, announcement: 'Closed for maintenance' } });
    expect(env.post({ action: 'config' }).data.settings).toMatchObject({ isOpenNow: false, announcement: 'Closed for maintenance' });
    expect(env.post({ action: 'register', idToken: env.login('o231042@rguktong.ac.in'), registration: { ...form, dept: 'CSE', subjectIds: cur.E2.CSE.map((s: any) => s.id) } })).toMatchObject({ ok: false, code: 'CLOSED' });
  });

  it('only @rguktong.ac.in accounts can sign in (no test accounts)', () => {
    expect(env.props.TEST_ACCOUNTS).toBeUndefined();
    env.props.TEST_ACCOUNTS = JSON.stringify({ 'someone@gmail.com': { dept: 'CSE', year: 'E2' } }); // ignored
    expect(env.post({ action: 'me', idToken: env.login('someone@gmail.com', { hd: undefined }) })).toMatchObject({ ok: false, code: 'FORBIDDEN' });
  });

  it('removeTestData() deletes the old property, TEST rows and their PDFs, and leaves real rows', () => {
    const real = env.post({ action: 'register', idToken: env.login('o224417@rguktong.ac.in'), registration: form }).data.registration;
    const rows = env.sheets.get('Registrations')!;
    rows[0][19] = 'Test';
    rows.push(['ONG-202627-S2-CSE-E2-T001', new Date(), 'x@gmail.com', 'TEST-CSE-E2', 'TEST', "'9000000001", 'E2', 'CSE', '2026-27-S2', '', 19.5, 'Registered', '', '[]', 'AAAAA-BBBBB', '', '', '', '', 'TEST']);
    env.props.TEST_ACCOUNTS = '{}';
    expect(env.ctx.removeTestData()).toBe(1);
    expect(env.props.TEST_ACCOUNTS).toBeUndefined();
    expect(rows.map((r) => r[0])).toEqual(['Registration ID', real.regId]);
    expect(rows[0][19]).toBe('');
    expect(env.ctx.removeTestData()).toBe(0);
  });

  it('a gmail token claiming the college hd, or a college email without hd, is rejected', () => {
    expect(env.post({ action: 'me', idToken: env.login('o224417@gmail.com') })).toMatchObject({ ok: false, code: 'FORBIDDEN' });
    expect(env.post({ action: 'me', idToken: env.login('o224417@rguktong.ac.in', { exp: String(Math.floor(Date.now() / 1000) - 10) }) })).toMatchObject({ ok: false, code: 'AUTH' });
    expect(env.post({ action: 'me', idToken: env.login('o224417@rguktong.ac.in', { iss: 'evil.example' }) })).toMatchObject({ ok: false, code: 'AUTH' });
  });

  it('registration numbers never repeat after a delete', () => {
    const a = env.post({ action: 'register', idToken: env.login('o224417@rguktong.ac.in'), registration: form }).data.registration;
    const b = env.post({ action: 'register', idToken: env.login('o224418@rguktong.ac.in'), registration: form }).data.registration;
    expect([a.regId, b.regId]).toEqual(['ONG-202627-S2-CSE-E3-0001', 'ONG-202627-S2-CSE-E3-0002']);
    env.post({ action: 'adminDelete', idToken: env.login('ncs@rguktong.ac.in'), regId: b.regId, reason: 'dup' });
    const c = env.post({ action: 'register', idToken: env.login('o224419@rguktong.ac.in'), registration: form }).data.registration;
    expect(c.regId).toBe('ONG-202627-S2-CSE-E3-0003');
  });

  it('escapes spreadsheet formulas, hides internal errors and rejects unknown actions', () => {
    env.post({ action: 'adminSettings', idToken: env.login('ncs@rguktong.ac.in'), settings: { open: true, announcement: '=HYPERLINK("http://evil","x")' } });
    expect(env.sheets.get('Settings')!.find((r) => r[0] === 'announcement')![1]).toBe('\'=HYPERLINK("http://evil","x")');
    env.post({ action: 'adminDelete', idToken: env.login('ncs@rguktong.ac.in'), regId: 'nope', reason: '+cmd|calc' });
    for (const row of env.sheets.get('Audit')!.slice(1)) for (const c of row) if (typeof c === 'string') expect(c).not.toMatch(/^[=+\-@]/);
    expect(env.post({ action: 'eval', idToken: env.login('ncs@rguktong.ac.in') })).toMatchObject({ ok: false, code: 'BAD_REQUEST' });
    const sid = env.props.SPREADSHEET_ID;
    delete env.props.SPREADSHEET_ID;
    const r = env.post({ action: 'me', idToken: env.login('o224417@rguktong.ac.in') });
    expect(r).toMatchObject({ ok: false, code: 'UNAVAILABLE' });
    expect(r.error).not.toMatch(/SPREADSHEET_ID|setup/);
    env.props.SPREADSHEET_ID = sid;
    // without a GOOGLE_CLIENT_ID property the built-in default client ID is the expected audience
    delete env.props.GOOGLE_CLIENT_ID;
    expect(env.post({ action: 'me', idToken: env.login('o224417@rguktong.ac.in', { k: 1 }) })).toMatchObject({ ok: false, code: 'AUTH' });
    expect(env.post({ action: 'me', idToken: env.login('o224417@rguktong.ac.in', { aud: '406293612411-v4o1qi0gtgitjubq2hc9vtai9suhd96a.apps.googleusercontent.com' }) }).ok).toBe(true);
  });

  it('verification links use PUBLIC_URL (default site, overridable, "none" disables)', () => {
    const tok = env.login('o224417@rguktong.ac.in');
    env.props.PUBLIC_URL = 'none';
    env.post({ action: 'register', idToken: tok, registration: form });
    expect(env.sent[0].body).not.toMatch(/https?:\/\//);
    env.props.PUBLIC_URL = 'https://reg.example.edu/';
    env.post({ action: 'resendMine', idToken: tok });
    expect(env.sent[1].body).toMatch(/https:\/\/reg\.example\.edu\/#\/verify\/ONG-202627-S2-CSE-E3-0001\?c=/);
    expect(env.sent[1]).toMatchObject({ name: 'RGUKT Ongole Semester Registration', replyTo: 'ncs@rguktong.ac.in' });
    expect(env.sent[1].htmlBody).toMatch(/ncs@rguktong\.ac\.in/);
    expect((env.sent[1].body + env.sent[1].htmlBody)).not.toMatch(/please do not reply/i);
  });

  it('syncCurriculum() copies subject changes into an already-seeded sheet and leaves Joy of Computing active', () => {
    const rows = env.sheets.get('Curriculum')!;
    // a stale sheet still holding the earlier Measurement / retired-Joy state
    const r2 = rows.find((x) => x[2] === 'E3-EEE-02')!;
    r2[3] = '23EEXX46'; r2[4] = 'Elective-2: Measurement and Instrumentation';
    rows.find((x) => x[2] === 'E3-EEE-04')![4] = 'Open Elective-2: Smart Grid/ Introduction to Industry 4.0 and Industrial Internet of Things';
    const r3 = rows.find((x) => x[2] === 'E3-EEE-03')!;
    r3[10] = true; // already on (or reactivated); sync must not switch it off
    rows.find((x) => x[2] === 'E3-CSE-01')![10] = false; // a hand-deactivated row stays deactivated
    rows.push(['E3', 'EEE', 'MY-EXTRA-1', '23EE9999', 'Hand-added row', 0, 'theory', 'EEE', false, false, true]);
    env.ctx.clearConfigCache_();
    expect(env.post({ action: 'config' }).data.curriculum.E3.EEE.length).toBe(9);
    const out = env.ctx.syncCurriculum();
    expect(out.updated.length).toBe(2);
    expect(out.added).toEqual([]);
    expect(out.deactivated).toEqual([]);
    const eee = env.post({ action: 'config' }).data.curriculum.E3.EEE;
    expect(eee.find((s: any) => s.id === 'E3-EEE-02')).toMatchObject({ code: '23EE3205', name: 'Elective-2: Non Conventional Energy Sources', credits: 3 });
    expect(eee.find((s: any) => s.id === 'E3-EEE-04').name).toBe('Open Elective: Smart Grid');
    expect(eee.find((s: any) => s.id === 'E3-EEE-03')).toMatchObject({ code: 'NPTEL', name: 'Open Elective-1:The Joy of Computing using Python', credits: 3 });
    expect(eee.find((s: any) => s.id === 'MY-EXTRA-1')).toBeTruthy();
    expect(rows.find((x) => x[2] === 'E3-CSE-01')![10]).toBe(false);
    expect(rows.find((x) => x[2] === 'E3-EEE-03')![10]).toBe(true);
    const again = env.ctx.syncCurriculum();
    expect([again.updated, again.added, again.deactivated]).toEqual([[], [], []]);
    const ok = env.post({ action: 'register', idToken: env.login('o224499@rguktong.ac.in'), registration: { ...form, dept: 'EEE', subjectIds: ['E3-EEE-03'] } });
    expect(ok.ok).toBe(true);
  });

  it('a Roster Year override lets a detained o21 student register for E3 subjects', () => {
    const email = 'o211104@rguktong.ac.in';
    env.sheets.get('Roster')!.push(['O211104', '', 'E3', '']);
    const me = env.post({ action: 'me', idToken: env.login(email) }).data;
    expect(me.identity).toMatchObject({ id: 'O211104', yearCode: 'E3', yearOverridden: true, eligible: true });
    const r = env.post({ action: 'register', idToken: env.login(email), registration: form });
    expect(r.ok).toBe(true);
    expect(r.data.registration).toMatchObject({ studentId: 'O211104', year: 'E3', dept: 'CSE' });
    expect(r.data.registration.regId).toMatch(/-CSE-E3-/);
    // without a roster row, an o21 student is still recorded as E4, but may tick E3 subjects
    const other = env.post({ action: 'register', idToken: env.login('o219998@rguktong.ac.in'), registration: form });
    expect(other.ok).toBe(true);
    expect(other.data.registration).toMatchObject({ year: 'E4', studentId: 'O219998' });
    expect(other.data.registration.regId).toMatch(/-CSE-E4-/);
    expect(other.data.registration.subjects.every((s: any) => s.year === 'E3')).toBe(true);
    expect(env.post({ action: 'me', idToken: env.login('o219998@rguktong.ac.in') }).data.identity.yearCode).toBe('E4');
  });
});
