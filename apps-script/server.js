// =====================================================================================
//  SERVER  (runs as the script owner, ncs@rguktong.ac.in; every request is re-checked here)
// =====================================================================================
var APP = {
  ROOT: 'RGUKT Ongole Semester Registration',
  SPREADSHEET_TITLE: 'RGUKT Ongole Semester Registration - Data',
  REG_SHEET: 'Registrations',
  CUR_SHEET: 'Curriculum',
  SET_SHEET: 'Settings',
  AUDIT_SHEET: 'Audit',
  ROSTER_SHEET: 'Roster',
  REG_HEADERS: ['Registration ID', 'Timestamp', 'Email', 'Student ID', 'Name', 'Mobile', 'Year', 'Department', 'Semester',
    'Subject Codes', 'Total Credits', 'Status', 'Subject Names', 'Subjects JSON', 'Verify Code', 'PDF File ID',
    'Email Status', 'Updated At', 'Updated By'],
  CUR_HEADERS: ['Year', 'Department', 'Subject ID', 'Code', 'Name', 'Credits', 'Type', 'Offered By', 'NPTEL', 'Elective', 'Active'],
  AUDIT_HEADERS: ['Timestamp', 'Actor', 'Action', 'Registration ID', 'Details'],
  ROSTER_HEADERS: ['Student ID', 'Name', 'Year', 'Department'],
  RATE_PER_MIN: 40,
  REGISTER_PER_10MIN: 6,
  MAX_ZIP: 150,
  // Public defaults so the owner does not have to type Script Properties. A Script Property with the
  // same name always wins (set PUBLIC_URL to "none" to print only the verification code).
  DEFAULT_GOOGLE_CLIENT_ID: '406293612411-v4o1qi0gtgitjubq2hc9vtai9suhd96a.apps.googleusercontent.com',
  DEFAULT_PUBLIC_URL: 'https://dataong.in/',
  MAX_BODY: 2500000, // bytes; the roster upload is the largest legitimate request
  CONFIG_PER_MIN: 900, // unauthenticated, across all visitors (Apps Script cannot see client IPs)
};
// Script cache is shared by every deployment of this project. Version these keys so an older
// deployed Code.gs cannot serve a stale config (without features) to a newer one. Auth (tok:)
// and rate-limit (rl:) keys stay unversioned so sessions remain compatible.
var CACHE_CONFIG = 'config:v3';
var CACHE_CURRICULUM = 'curriculum:v3';
var ACTIONS = { me: 1, register: 1, myPdf: 1, resendMine: 1, adminData: 1, adminPdf: 1, adminZip: 1, adminUpdate: 1, adminDelete: 1,
  adminReopen: 1, adminResend: 1, adminSettings: 1, adminRoster: 1, adminAudit: 1 };
var GENERIC_UNAVAILABLE = 'The registration service is not available right now. Please try again later.';
var ACTIVE = 'Registered';

function props_() { return PropertiesService.getScriptProperties(); }
function prop_(k, d) { var v = props_().getProperty(k); return v === null || v === '' ? d : v; }
/** Public site address used in e-mails / QR codes. Comes ONLY from the PUBLIC_URL Script Property. */
function appUrl_() {
  var u = String(prop_('PUBLIC_URL', prop_('APP_URL', APP.DEFAULT_PUBLIC_URL)) || '').trim();
  if (!/^https:\/\/[a-z0-9.-]+(:\d+)?(\/[\w.~%\/-]*)?$/i.test(u)) return '';
  return /\/$/.test(u) ? u : u + '/';
}
/** Never let user-supplied text become a spreadsheet formula. */
function cell_(v) { return Core.cellSafe(v); }

// ---------------------------------- HTTP ------------------------------------------
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === 'verify') return json_(safe_(function () { return verify_(p); }));
  // Not cached: used to tell a new deployment from an old one even when 'config' cache is stale.
  return json_({ ok: true, service: 'rgukt-ongole-semester-registration', term: Core.ACADEMIC.termKey, time: new Date().toISOString(), features: { crossYearSubjects: true } });
}

function doPost(e) {
  return json_(safe_(function () {
    var raw = (e && e.postData && e.postData.contents) || '{}';
    if (raw.length > APP.MAX_BODY) throw fail_('BAD_REQUEST', 'Request too large.');
    var body = {};
    try { body = JSON.parse(raw); } catch (x) { throw fail_('BAD_REQUEST', 'Malformed request.'); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw fail_('BAD_REQUEST', 'Malformed request.');
    var a = String(body.action || '').slice(0, 32);
    if (a === 'config') { rateLimit_('public', 'config', APP.CONFIG_PER_MIN, 60); return config_(); }
    if (a === 'verify') return verify_(body);
    if (!ACTIONS[a]) throw fail_('BAD_REQUEST', 'Unknown action.');
    var user = verifyIdToken_(body.idToken);
    rateLimit_(user.email, 'any', APP.RATE_PER_MIN, 60);
    var role = Core.roleFor(user.email);
    if (role.role === 'rejected') throw fail_('FORBIDDEN', role.reason);
    switch (a) {
      case 'me': return me_(user, role);
      case 'register': need_(role, 'student'); return register_(user, body);
      case 'myPdf': need_(role, 'student'); return myPdf_(user);
      case 'resendMine': need_(role, 'student'); return resendMine_(user);
      case 'adminData': needAdmin_(role); return adminData_(role);
      case 'adminPdf': needAdmin_(role); return adminPdf_(role, body);
      case 'adminZip': needAdmin_(role); return adminZip_(role, body);
      case 'adminUpdate': need_(role, 'super'); return adminUpdate_(role, body);
      case 'adminDelete': need_(role, 'super'); return adminDelete_(role, body);
      case 'adminReopen': need_(role, 'super'); return adminReopen_(role, body);
      case 'adminResend': need_(role, 'super'); return adminResend_(role, body);
      case 'adminSettings': need_(role, 'super'); return adminSettings_(role, body);
      case 'adminRoster': need_(role, 'super'); return adminRoster_(role, body);
      case 'adminAudit': need_(role, 'super'); return adminAudit_();
    }
    throw fail_('BAD_REQUEST', 'Unknown action.');
  }));
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function fail_(code, msg) { var e = new Error(msg); e.code = code; return e; }
function safe_(fn) {
  try { var data = fn(); return { ok: true, data: data }; }
  catch (e) {
    // Only messages we wrote ourselves (with a code) reach the browser; everything else is logged and hidden.
    if (!e || !e.code) { console.error(e && e.stack || e); return { ok: false, code: 'SERVER', fields: null, error: 'Something went wrong on the server. Please try again in a minute.' }; }
    if (e.code === 'CONFIG') { console.error('CONFIG: ' + e.message); return { ok: false, code: 'UNAVAILABLE', fields: null, error: GENERIC_UNAVAILABLE }; }
    return { ok: false, code: e.code, fields: e.fields || null, error: e.message };
  }
}
function need_(role, r) { if (role.role !== r) throw fail_('FORBIDDEN', 'You do not have access to this action.'); }
function needAdmin_(role) { if (role.role !== 'super' && role.role !== 'hod') throw fail_('FORBIDDEN', 'Dashboard access is limited to the Dean office and HoDs.'); }

// ---------------------------------- Auth -------------------------------------------
function verifyIdToken_(tok) {
  if (!tok || typeof tok !== 'string' || tok.length > 4096) throw fail_('AUTH', 'Please sign in with Google again.');
  var cid = prop_('GOOGLE_CLIENT_ID', APP.DEFAULT_GOOGLE_CLIENT_ID);
  if (!cid) throw fail_('CONFIG', 'GOOGLE_CLIENT_ID Script Property missing.');
  var cache = CacheService.getScriptCache();
  var key = 'tok:' + hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, tok));
  var hit = cache.get(key);
  if (hit) return JSON.parse(hit);
  var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(tok), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw fail_('AUTH', 'Your sign-in has expired. Please sign in again.');
  var p = {};
  try { p = JSON.parse(res.getContentText()); } catch (x) { throw fail_('AUTH', 'Please sign in with Google again.'); }
  var now = Math.floor(Date.now() / 1000);
  var again = 'Your sign-in could not be verified. Please sign in again.';
  if (p.aud !== cid) throw fail_('AUTH', again);
  if (p.iss !== 'accounts.google.com' && p.iss !== 'https://accounts.google.com') throw fail_('AUTH', again);
  if (!(Number(p.exp) > now) || Number(p.iat) > now + 300) throw fail_('AUTH', 'Your sign-in has expired. Please sign in again.');
  var email = String(p.email || '').trim().toLowerCase();
  if (!email || email.length > 254 || String(p.email_verified) !== 'true') throw fail_('AUTH', again);
  var hd = String(p.hd || '').toLowerCase();
  var college = hd === Core.DOMAIN && /@rguktong\.ac\.in$/.test(email);
  if (!college) throw fail_('FORBIDDEN', 'Please sign in with your @' + Core.DOMAIN + ' account.');
  var user = { email: email, name: String(p.name || '').slice(0, 120), picture: /^https:\/\/[a-z0-9.-]*googleusercontent\.com\//.test(String(p.picture || '')) ? String(p.picture) : '' };
  cache.put(key, JSON.stringify(user), Math.max(30, Math.min(1800, Number(p.exp) - now - 30)));
  return user;
}
function hex_(bytes) { return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function rateLimit_(who, bucket, max, windowSec) {
  var c = CacheService.getScriptCache();
  var k = 'rl:' + bucket + ':' + who + ':' + Math.floor(Date.now() / 1000 / windowSec);
  var n = Number(c.get(k) || 0) + 1;
  c.put(k, String(n), windowSec + 5);
  if (n > max) throw fail_('RATE', 'Too many requests. Please wait a minute and try again.');
}

// ---------------------------------- Storage ----------------------------------------
function ss_() {
  var id = prop_('SPREADSHEET_ID', '');
  if (!id) throw fail_('CONFIG', 'SPREADSHEET_ID missing - run setup().');
  return SpreadsheetApp.openById(id);
}
function sheet_(name) { var s = ss_().getSheetByName(name); if (!s) throw fail_('CONFIG', 'Missing sheet "' + name + '". Run setup() again.'); return s; }
function rowsOf_(name) {
  var sh = sheet_(name), last = sh.getLastRow();
  if (last < 2) return [];
  var vals = sh.getRange(2, 1, last - 1, sh.getLastColumn()).getValues();
  return vals.map(function (r, i) { r._row = i + 2; return r; });
}
function regFromRow_(r) {
  var subjects = [];
  try { subjects = JSON.parse(r[13] || '[]'); } catch (e) { subjects = []; }
  return {
    regId: String(r[0]), createdAt: toIso_(r[1]), email: String(r[2]), studentId: String(r[3]), name: String(r[4]),
    mobile: String(r[5]), year: String(r[6]), dept: String(r[7]), termKey: String(r[8]), subjects: subjects,
    totalCredits: Number(r[10]), status: String(r[11]), verifyCode: String(r[14]), pdfFileId: String(r[15] || ''),
    emailStatus: String(r[16] || ''), updatedAt: toIso_(r[17]), updatedBy: String(r[18] || ''), _row: r._row,
  };
}
function rowFromReg_(g) {
  return [g.regId, new Date(g.createdAt), g.email, g.studentId, g.name, "'" + g.mobile, g.year, g.dept, g.termKey,
    g.subjects.map(function (s) { return s.code; }).join(', '), g.totalCredits, g.status,
    g.subjects.map(function (s) { return s.name; }).join('; '), JSON.stringify(g.subjects), g.verifyCode, g.pdfFileId || '',
    g.emailStatus || '', g.updatedAt ? new Date(g.updatedAt) : '', g.updatedBy || ''].map(cell_);
}
function toIso_(v) { if (!v) return ''; var d = v instanceof Date ? v : new Date(v); return isNaN(d.getTime()) ? '' : d.toISOString(); }
function allRegs_() { return rowsOf_(APP.REG_SHEET).map(regFromRow_).filter(function (g) { return g.regId; }); }
function writeReg_(g) { sheet_(APP.REG_SHEET).getRange(g._row, 1, 1, APP.REG_HEADERS.length).setValues([rowFromReg_(g)]); }
function findReg_(regId) {
  var g = allRegs_().filter(function (x) { return x.regId === String(regId || ''); })[0];
  if (!g) throw fail_('NOT_FOUND', 'Registration not found.');
  return g;
}
function activeRegFor_(email) {
  return allRegs_().filter(function (g) { return g.email === email && g.termKey === Core.ACADEMIC.termKey && g.status === ACTIVE; })[0] || null;
}
function latestReopenedRegFor_(email) {
  var list = allRegs_().filter(function (g) { return g.email === email && g.termKey === Core.ACADEMIC.termKey && g.status === 'Re-opened'; });
  list.sort(function (a, b) {
    var ta = Date.parse(a.updatedAt || a.createdAt || '') || 0;
    var tb = Date.parse(b.updatedAt || b.createdAt || '') || 0;
    return tb - ta;
  });
  return list[0] || null;
}
function audit_(actor, action, regId, details) {
  var d = typeof details === 'string' ? details : JSON.stringify(details);
  sheet_(APP.AUDIT_SHEET).appendRow([new Date(), actor, action, regId || '', String(d || '').slice(0, 45000)].map(cell_));
}

function roster_() {
  return rowsOf_(APP.ROSTER_SHEET).map(function (r) {
    return { studentId: String(r[0]).trim().toUpperCase(), name: String(r[1] || ''), year: String(r[2] || '').toUpperCase(), dept: String(r[3] || '').toUpperCase() };
  }).filter(function (r) { return r.studentId; });
}
/** Student identity, with a Roster Year override when one is set (detained students). */
function identity_(email) {
  var cur = curriculum_();
  return Core.applyRosterOverride(Core.parseStudentEmail(email, cur), roster_(), cur);
}

function curriculum_() {
  var c = CacheService.getScriptCache(), hit = c.get(CACHE_CURRICULUM);
  if (hit) return JSON.parse(hit);
  var out = {};
  rowsOf_(APP.CUR_SHEET).forEach(function (r) {
    if (!r[0] || !r[1] || String(r[10]).toUpperCase() === 'FALSE') return;
    var y = String(r[0]).trim(), d = String(r[1]).trim().toUpperCase();
    var s = { id: String(r[2]).trim(), code: String(r[3]).trim(), name: String(r[4]).trim(), credits: Number(r[5]) || 0, type: String(r[6] || 'theory').trim() };
    if (r[7]) s.offeredBy = String(r[7]);
    if (String(r[8]).toUpperCase() === 'TRUE') s.nptel = true;
    if (String(r[9]).toUpperCase() === 'TRUE') s.elective = true;
    ((out[y] = out[y] || {})[d] = out[y][d] || []).push(s);
  });
  if (!Object.keys(out).length) out = Core.CURRICULUM;
  c.put(CACHE_CURRICULUM, JSON.stringify(out), 300);
  return out;
}

function settings_() {
  var s = { open: true, opensAt: '', closesAt: '', announcement: '', tone: 'info' };
  rowsOf_(APP.SET_SHEET).forEach(function (r) {
    var k = String(r[0]), v = r[1];
    if (k === 'registrationOpen') s.open = String(v).toUpperCase() !== 'FALSE';
    if (k === 'opensAt') s.opensAt = toIso_(v);
    if (k === 'closesAt') s.closesAt = toIso_(v);
    if (k === 'announcement') s.announcement = String(v || '');
    if (k === 'announcementTone') s.tone = String(v || 'info');
  });
  var now = Date.now();
  s.isOpenNow = s.open && (!s.opensAt || now >= new Date(s.opensAt).getTime()) && (!s.closesAt || now <= new Date(s.closesAt).getTime());
  return s;
}

// ---------------------------------- Public -----------------------------------------
function config_() {
  var c = CacheService.getScriptCache(), hit = c.get(CACHE_CONFIG);
  if (hit) return JSON.parse(hit);
  var out = { term: Core.ACADEMIC, settings: settings_(), curriculum: curriculum_(), features: { crossYearSubjects: true } };
  try { c.put(CACHE_CONFIG, JSON.stringify(out), 60); } catch (e) { }
  return out;
}
function clearConfigCache_() {
  var c = CacheService.getScriptCache();
  c.remove(CACHE_CONFIG); c.remove(CACHE_CURRICULUM);
  c.remove('config'); c.remove('curriculum'); // legacy keys written by older deployments
}

function verify_(p) {
  var id = String(p.regId || p.id || '').slice(0, 64), code = String(p.code || p.c || '').toUpperCase().slice(0, 16);
  rateLimit_('public', 'verify', 120, 60);
  if (!/^ONG-[A-Z0-9-]{6,58}$/.test(id) || !/^[2-9A-Z]{5}-[2-9A-Z]{5}$/.test(code)) return { valid: false };
  var g = allRegs_().filter(function (x) { return x.regId === id; })[0];
  if (!g || !code || g.verifyCode !== code) return { valid: false };
  return { valid: g.status === ACTIVE, status: g.status, regId: g.regId, studentId: g.studentId, name: g.name, year: g.year,
    dept: g.dept, totalCredits: g.totalCredits, subjects: g.subjects.map(function (s) { return s.code; }), createdAt: g.createdAt, updatedAt: g.updatedAt };
}

// ---------------------------------- Student ----------------------------------------
/**
 * Registration numbers never repeat, even after a delete: a per-(term, dept, year) counter in Script
 * Properties is combined with the highest number already in the sheet. Must be called inside the lock.
 */
function nextRegId_(regs, dept, year) {
  var same = regs.filter(function (x) { return x.termKey === Core.ACADEMIC.termKey && x.dept === dept && x.year === year; });
  var key = 'SEQ:' + Core.ACADEMIC.termKey + ':' + dept + ':' + year, p = props_();
  var n = Number(p.getProperty(key) || 0);
  same.forEach(function (x) { n = Math.max(n, Core.regSeq(x.regId)); });
  n += 1;
  p.setProperty(key, String(n));
  return Core.formatRegId(dept, year, n);
}
function me_(user, role) {
  var out = { email: user.email, name: user.name, picture: user.picture, role: role.role, depts: role.depts, settings: settings_() };
  if (role.role === 'student') {
    out.identity = identity_(user.email);
    out.registration = publicReg_(activeRegFor_(user.email));
    if (!out.registration) out.priorRegistration = publicReg_(latestReopenedRegFor_(user.email));
  }
  return out;
}
function publicReg_(g) { if (!g) return null; var o = JSON.parse(JSON.stringify(g)); delete o._row; delete o.pdfFileId; return o; }

function register_(user, body) {
  rateLimit_(user.email, 'register', APP.REGISTER_PER_10MIN, 600);
  var st = settings_();
  if (!st.isOpenNow) throw fail_('CLOSED', 'Registration is closed right now. Please contact the Dean office.');
  var cur = curriculum_();
  var who = identity_(user.email);
  var input = body.registration && typeof body.registration === 'object' ? body.registration : {};
  var v = Core.validateRegistration({ dept: input.dept, name: input.name, mobile: input.mobile, subjectIds: input.subjectIds, declaration: input.declaration === true }, who, cur, { anyYearOfDept: true });
  if (!v.ok) { var e = fail_('INVALID', 'Please correct the highlighted fields.'); e.fields = v.errors; throw e; }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) throw fail_('BUSY', 'Many students are registering right now. Please press Submit again.');
  var g;
  try {
    var regs = allRegs_();
    var dup = regs.filter(function (x) { return x.email === user.email && x.termKey === Core.ACADEMIC.termKey && x.status === ACTIVE; })[0];
    if (dup) throw fail_('DUPLICATE', 'You have already registered for ' + Core.ACADEMIC.semesterLabel + ' (' + dup.regId + ').');
    g = {
      regId: nextRegId_(regs, v.value.dept, who.yearCode), createdAt: new Date().toISOString(), email: user.email,
      studentId: who.id, name: v.value.name, mobile: v.value.mobile, year: who.yearCode, dept: v.value.dept,
      termKey: Core.ACADEMIC.termKey, subjects: v.value.subjects.map(function (s) { return { code: s.code, name: s.name, credits: s.credits, year: s.year }; }),
      totalCredits: v.value.totalCredits, status: ACTIVE, emailStatus: 'Pending',
    };
    g.verifyCode = sign_(g);
    var sh = sheet_(APP.REG_SHEET);
    sh.appendRow(rowFromReg_(g));
    g._row = sh.getLastRow();
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  var pdf = null;
  try { pdf = storePdf_(g); } catch (e) { console.error('PDF failed', e); g.emailStatus = 'PDF failed - retrying'; writeReg_(g); }
  if (pdf) deliver_(g, pdf);
  return { registration: publicReg_(g), pdfBase64: pdf ? Utilities.base64Encode(pdf.getBytes()) : null };
}

function myPdf_(user) {
  var g = activeRegFor_(user.email);
  if (!g) throw fail_('NOT_FOUND', 'No registration found for this semester.');
  return { fileName: g.regId + '.pdf', pdfBase64: Utilities.base64Encode(pdfOf_(g).getBytes()) };
}
function resendMine_(user) {
  rateLimit_(user.email, 'resend', 3, 3600);
  var g = activeRegFor_(user.email);
  if (!g) throw fail_('NOT_FOUND', 'No registration found for this semester.');
  deliver_(g, pdfOf_(g));
  return { emailStatus: g.emailStatus };
}

// ---------------------------------- PDF + mail -------------------------------------
function sign_(g) {
  var secret = prop_('VERIFY_SECRET', '');
  if (!secret) throw fail_('CONFIG', 'VERIFY_SECRET missing. Run setup().');
  var payload = Core.verifyPayload({ regId: g.regId, email: g.email, totalCredits: g.totalCredits, subjectCodes: g.subjects.map(function (s) { return s.code; }).join(',') });
  return Core.codeFromBytes(Utilities.computeHmacSha256Signature(payload, secret));
}
function verifyUrl_(g) { var base = appUrl_(); return base ? base + '#/verify/' + encodeURIComponent(g.regId) + '?c=' + g.verifyCode : ''; }
function buildPdf_(g) {
  var url = verifyUrl_(g);
  var html = Core.registrationHtml(g, { logoDataUri: Core.LOGO_DATA_URI, qrDataUri: Core.qrDataUri(url || (g.regId + ' ' + g.verifyCode), 3), verifyUrl: url });
  return HtmlService.createHtmlOutput(html).getAs(MimeType.PDF).setName(g.regId + '.pdf');
}
function folderPath_(parts) {
  var f = DriveApp.getFolderById(prop_('ROOT_FOLDER_ID', '') || setupFolders_());
  parts.forEach(function (p) { var it = f.getFoldersByName(p); f = it.hasNext() ? it.next() : f.createFolder(p); });
  return f;
}
function storePdf_(g) {
  var blob = buildPdf_(g);
  if (g.pdfFileId) { try { DriveApp.getFileById(g.pdfFileId).setTrashed(true); } catch (e) { } }
  var file = folderPath_(['PDFs', g.dept, g.year]).createFile(blob);
  g.pdfFileId = file.getId();
  writeReg_(g);
  return blob;
}
function pdfOf_(g) {
  if (g.pdfFileId) { try { return DriveApp.getFileById(g.pdfFileId).getBlob().setName(g.regId + '.pdf'); } catch (e) { } }
  return storePdf_(g);
}
function deliver_(g, pdf) {
  if (MailApp.getRemainingDailyQuota() < 1) { g.emailStatus = 'Queued (daily mail quota)'; writeReg_(g); return; }
  try {
    MailApp.sendEmail({ to: g.email, subject: 'Semester registration confirmed - ' + g.regId + ' (' + Core.ACADEMIC.semesterLabel + ', ' + Core.ACADEMIC.ayLabel + ')',
      htmlBody: mailHtml_(g), body: mailText_(g), name: Core.SERVICE_NAME, replyTo: Core.CONTACT_EMAIL, attachments: [pdf] });
    g.emailStatus = 'Sent ' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd MMM yyyy, hh:mm a');
  } catch (e) { g.emailStatus = 'Queued (' + String(e.message || e).slice(0, 60) + ')'; }
  writeReg_(g);
}
function esc_(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function mailText_(g) {
  return 'Dear ' + g.name + ',\n\nYour registration for ' + Core.ACADEMIC.semesterLabel + ', ' + Core.ACADEMIC.ayLabel + ' is confirmed.\n' +
    'Registration No: ' + g.regId + '\nSubjects: ' + g.subjects.length + ' | Total credits: ' + g.totalCredits +
    '\n\nYour registration form (PDF) is attached. Print it and submit the hard copy to the Office of the Head of the Department.\n' +
    (verifyUrl_(g) ? 'Verify: ' + verifyUrl_(g) + '\n' : 'Verification code: ' + g.verifyCode + '\n') +
    '\nThis is an official message from ' + Core.SERVICE_NAME + ', operated by the institution.\nFor questions, write to ' + Core.CONTACT_EMAIL + '.\n';
}
function mailHtml_(g) {
  var dept = Core.deptByCode(g.dept), rows = g.subjects.map(function (s, i) {
    var y = s.year || g.year || '';
    return '<tr><td style="padding:6px 8px;border-bottom:1px solid #eee3d3;color:#6b6457">' + (i + 1) + '</td><td style="padding:6px 8px;border-bottom:1px solid #eee3d3">' + esc_(y) +
      '</td><td style="padding:6px 8px;border-bottom:1px solid #eee3d3;font-family:Menlo,Consolas,monospace;font-size:12px">' + esc_(s.code) +
      '</td><td style="padding:6px 8px;border-bottom:1px solid #eee3d3">' + esc_(s.name) + '</td><td style="padding:6px 8px;border-bottom:1px solid #eee3d3;text-align:right">' + s.credits + '</td></tr>';
  }).join('');
  return '<div style="background:#f5efe3;padding:24px 12px;font-family:Georgia,serif;color:#1e2b2a">' +
    '<div style="max-width:600px;margin:0 auto;background:#fffdf8;border:1px solid #e6dccb;border-radius:14px;overflow:hidden">' +
    '<div style="background:#15524b;color:#fdf6e8;padding:20px 24px"><div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;opacity:.8">RGUKT Ongole &middot; Dean Office</div>' +
    '<div style="font-size:22px;margin-top:6px">Your semester registration is confirmed</div></div>' +
    '<div style="padding:22px 24px;font-family:Helvetica,Arial,sans-serif;font-size:14px;line-height:1.55">' +
    '<p style="margin:0 0 12px">Dear <b>' + esc_(g.name) + '</b>,</p>' +
    '<p style="margin:0 0 16px">Your course registration for <b>' + Core.ACADEMIC.semesterLabel + ', ' + Core.ACADEMIC.ayLabel + '</b> has been recorded. The signed-off form is attached as a PDF.</p>' +
    '<table style="width:100%;border-collapse:collapse;background:#f8f3ea;border-radius:10px;margin-bottom:16px"><tr>' +
    '<td style="padding:12px 14px"><div style="font-size:11px;color:#7a6f5c;text-transform:uppercase;letter-spacing:1px">Registration No.</div><div style="font-family:Menlo,Consolas,monospace;font-size:14px;margin-top:2px">' + esc_(g.regId) + '</div></td>' +
    '<td style="padding:12px 14px"><div style="font-size:11px;color:#7a6f5c;text-transform:uppercase;letter-spacing:1px">ID &middot; Branch &middot; Year</div><div style="margin-top:2px">' + esc_(g.studentId) + ' &middot; ' + esc_(dept ? dept.short : g.dept) + ' &middot; ' + esc_(g.year) + '</div></td>' +
    '<td style="padding:12px 14px;text-align:right"><div style="font-size:11px;color:#7a6f5c;text-transform:uppercase;letter-spacing:1px">Credits</div><div style="font-size:20px;color:#b5532c;margin-top:2px"><b>' + g.totalCredits + '</b></div></td></tr></table>' +
    '<table style="width:100%;border-collapse:collapse;font-size:13px">' + rows + '</table>' +
    '<p style="margin:18px 0 6px"><b>Next step:</b> print the attached form, sign it and submit the hard copy to the Office of the Head of the Department.</p>' +
    '<p style="margin:0 0 18px;color:#6b6457;font-size:12px">Verification code <b>' + esc_(g.verifyCode) + '</b>' +
    (appUrl_() ? ' &middot; <a style="color:#15524b" href="' + esc_(verifyUrl_(g)) + '">Verify this registration</a> &middot; <a style="color:#15524b" href="' + esc_(appUrl_()) + '#/my">Open my registration</a>' : '') + '</p>' +
    '<p style="margin:0;color:#6b6457;font-size:12px">This is an official message from ' + esc_(Core.SERVICE_NAME) + ', operated by the institution. For questions, write to <a style="color:#15524b" href="mailto:' + esc_(Core.CONTACT_EMAIL) + '">' + esc_(Core.CONTACT_EMAIL) + '</a>.</p>' +
    '</div></div></div>';
}

/** Time-driven trigger (every 15 min, installed by setup): retries PDFs/e-mails that could not go out. */
function processEmailQueue() {
  var regs = allRegs_().filter(function (g) { return g.status === ACTIVE && !/^Sent/.test(g.emailStatus); });
  for (var i = 0; i < regs.length; i++) {
    if (MailApp.getRemainingDailyQuota() < 1) break;
    var g = regs[i];
    try { deliver_(g, g.pdfFileId ? pdfOf_(g) : storePdf_(g)); } catch (e) { console.error('queue', g.regId, e); }
  }
}

// ---------------------------------- Admin ------------------------------------------
function scoped_(role) {
  return allRegs_().filter(function (g) { return g.termKey === Core.ACADEMIC.termKey && Core.canSeeDept(role, g.dept); });
}
function adminData_(role) {
  var regs = scoped_(role).map(function (g) { var o = publicReg_(g); return o; });
  var roster = rowsOf_(APP.ROSTER_SHEET).map(function (r) { return { studentId: String(r[0]).trim().toUpperCase(), name: String(r[1] || ''), year: String(r[2] || ''), dept: String(r[3] || '').toUpperCase() }; })
    .filter(function (r) { return r.studentId && (role.role === 'super' || role.depts.indexOf(r.dept) >= 0); });
  return { role: role.role, depts: role.depts, regs: regs, roster: roster, settings: settings_(), curriculum: curriculum_(), mailQuota: MailApp.getRemainingDailyQuota() };
}
function scopedReg_(role, regId) {
  var g = findReg_(regId);
  if (!Core.canSeeDept(role, g.dept)) throw fail_('FORBIDDEN', 'This registration belongs to another department.');
  return g;
}
function adminPdf_(role, b) { var g = scopedReg_(role, b.regId); audit_(role.email, 'download-pdf', g.regId, ''); return { fileName: g.regId + '.pdf', pdfBase64: Utilities.base64Encode(pdfOf_(g).getBytes()) }; }
function adminZip_(role, b) {
  var ids = (Array.isArray(b.regIds) ? b.regIds : []).slice(0, APP.MAX_ZIP).map(function (x) { return String(x).slice(0, 64); });
  var blobs = ids.map(function (id) { return pdfOf_(scopedReg_(role, id)); });
  if (!blobs.length) throw fail_('INVALID', 'Choose at least one registration.');
  var zip = Utilities.zip(blobs, 'registrations.zip');
  audit_(role.email, 'download-zip', '', ids.length + ' forms');
  return { fileName: 'RGUKT-Ongole-' + Core.ACADEMIC.termKey + '-registrations.zip', zipBase64: Utilities.base64Encode(zip.getBytes()) };
}
function adminUpdate_(role, b) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var g = findReg_(b.regId), before = JSON.stringify({ name: g.name, mobile: g.mobile, dept: g.dept, subjects: g.subjects.map(function (s) { return s.code; }), status: g.status });
    var cur = curriculum_(), who = identity_(g.email), p = b.patch && typeof b.patch === 'object' ? b.patch : {};
    var subjectIds = Array.isArray(p.subjectIds) ? p.subjectIds : null;
    if (!subjectIds) { // keep current subjects (match by code within the (possibly new) department, any year)
      var codes = g.subjects.map(function (s) { return s.code + '|' + s.name; });
      subjectIds = Core.allSubjectsForDept(cur, p.dept || g.dept).filter(function (s) { return codes.indexOf(s.code + '|' + s.name) >= 0; }).map(function (s) { return s.id; });
    }
    var v = Core.validateRegistration({ dept: p.dept || g.dept, name: p.name != null ? p.name : g.name, mobile: p.mobile != null ? p.mobile : g.mobile, subjectIds: subjectIds, declaration: true }, who, cur, { anyYearOfDept: true });
    if (!v.ok) { var e = fail_('INVALID', Object.keys(v.errors).map(function (k) { return v.errors[k]; }).join(' ')); throw e; }
    g.name = v.value.name; g.mobile = v.value.mobile; g.dept = v.value.dept;
    g.subjects = v.value.subjects.map(function (s) { return { code: s.code, name: s.name, credits: s.credits, year: s.year }; });
    g.totalCredits = v.value.totalCredits; g.updatedAt = new Date().toISOString(); g.updatedBy = role.email;
    g.verifyCode = sign_(g);
    writeReg_(g);
  } finally { lock.releaseLock(); }
  var pdf = storePdf_(g);
  if (b.resend) deliver_(g, pdf);
  audit_(role.email, 'edit', g.regId, { before: JSON.parse(before), after: { name: g.name, mobile: g.mobile, dept: g.dept, subjects: g.subjects.map(function (s) { return s.code; }) }, resent: !!b.resend });
  return { registration: publicReg_(g) };
}
function adminDelete_(role, b) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  var g;
  try { g = findReg_(b.regId); sheet_(APP.REG_SHEET).deleteRow(g._row); } finally { lock.releaseLock(); }
  if (g.pdfFileId) { try { DriveApp.getFileById(g.pdfFileId).setTrashed(true); } catch (e) { } }
  audit_(role.email, 'delete', g.regId, { reason: String(b.reason || '').slice(0, 300), snapshot: publicReg_(g) });
  return { deleted: g.regId };
}
function adminReopen_(role, b) {
  var g = findReg_(b.regId);
  g.status = 'Re-opened'; g.updatedAt = new Date().toISOString(); g.updatedBy = role.email;
  writeReg_(g);
  audit_(role.email, 'reopen', g.regId, { reason: String(b.reason || '').slice(0, 300) });
  return { registration: publicReg_(g) };
}
function adminResend_(role, b) { var g = findReg_(b.regId); deliver_(g, pdfOf_(g)); audit_(role.email, 'resend', g.regId, g.emailStatus); return { emailStatus: g.emailStatus }; }
function adminSettings_(role, b) {
  var s = b.settings || {}, sh = sheet_(APP.SET_SHEET);
  var vals = [['registrationOpen', s.open === false ? 'FALSE' : 'TRUE'], ['opensAt', s.opensAt ? new Date(s.opensAt) : ''], ['closesAt', s.closesAt ? new Date(s.closesAt) : ''],
    ['announcement', cell_(String(s.announcement || '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').slice(0, 500))], ['announcementTone', ['info', 'warn', 'success'].indexOf(s.tone) >= 0 ? s.tone : 'info']];
  sh.getRange(2, 1, vals.length, 2).setValues(vals);
  clearConfigCache_();
  audit_(role.email, 'settings', '', vals);
  return { settings: settings_() };
}
function adminRoster_(role, b) {
  var rows = (Array.isArray(b.rows) ? b.rows : []).slice(0, 20000).map(function (r) {
    r = r || {};
    var y = String(r.year || '').toUpperCase().trim(), d = String(r.dept || '').toUpperCase().trim();
    return [String(r.studentId || '').trim().toUpperCase().slice(0, 16), cell_(String(r.name || '').replace(/[\u0000-\u001f]/g, ' ').slice(0, 100)),
      /^E[1-4]$/.test(y) ? y : '', Core.deptByCode(d) ? d : ''];
  }).filter(function (r) { return /^[OSNR]\d{2}\d{2,8}$/.test(r[0]); });
  var sh = sheet_(APP.ROSTER_SHEET);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 4).clearContent();
  if (rows.length) sh.getRange(2, 1, rows.length, 4).setValues(rows);
  audit_(role.email, 'roster', '', rows.length + ' students');
  return { count: rows.length };
}
function adminAudit_() {
  return { entries: rowsOf_(APP.AUDIT_SHEET).slice(-500).reverse().map(function (r) { return { at: toIso_(r[0]), actor: r[1], action: r[2], regId: r[3], details: String(r[4]).slice(0, 2000) }; }) };
}

// ---------------------------------- Setup ------------------------------------------
function setupFolders_() {
  var p = props_(), id = p.getProperty('ROOT_FOLDER_ID');
  if (id) { try { DriveApp.getFolderById(id); return id; } catch (e) { } }
  var it = DriveApp.getFoldersByName(APP.ROOT), f = it.hasNext() ? it.next() : DriveApp.createFolder(APP.ROOT);
  p.setProperty('ROOT_FOLDER_ID', f.getId());
  return f.getId();
}
function ensureSheet_(ss, name, headers) {
  var s = ss.getSheetByName(name) || ss.insertSheet(name);
  s.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#15524b').setFontColor('#fdf6e8');
  s.setFrozenRows(1);
  return s;
}
/** Run once from the editor, signed in as the script owner (ncs@rguktong.ac.in). Safe to run again: it creates a fresh Sheet and Drive folder if none exist, and syncs the Curriculum tab. */
function setup() {
  var p = props_();
  var rootId = setupFolders_(), root = DriveApp.getFolderById(rootId);
  var ss = null, sid = p.getProperty('SPREADSHEET_ID');
  if (sid) { try { ss = SpreadsheetApp.openById(sid); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create(APP.SPREADSHEET_TITLE);
    DriveApp.getFileById(ss.getId()).moveTo(root);
    p.setProperty('SPREADSHEET_ID', ss.getId());
  }
  ss.setSpreadsheetTimeZone('Asia/Kolkata');
  var reg = ensureSheet_(ss, APP.REG_SHEET, APP.REG_HEADERS);
  reg.getRange('B:B').setNumberFormat('dd-mmm-yyyy hh:mm am/pm');
  reg.getRange('F:F').setNumberFormat('@');
  var cur = ensureSheet_(ss, APP.CUR_SHEET, APP.CUR_HEADERS);
  if (cur.getLastRow() < 2) {
    var rows = [];
    Object.keys(Core.CURRICULUM).forEach(function (y) {
      Object.keys(Core.CURRICULUM[y]).forEach(function (d) {
        Core.CURRICULUM[y][d].forEach(function (s) { rows.push([y, d, s.id, s.code, s.name, s.credits, s.type, s.offeredBy || '', !!s.nptel, !!s.elective, true]); });
      });
    });
    cur.getRange(2, 1, rows.length, APP.CUR_HEADERS.length).setValues(rows);
  }
  var set = ensureSheet_(ss, APP.SET_SHEET, ['Key', 'Value']);
  if (set.getLastRow() < 2) set.getRange(2, 1, 5, 2).setValues([['registrationOpen', 'TRUE'], ['opensAt', ''], ['closesAt', ''], ['announcement', ''], ['announcementTone', 'info']]);
  ensureSheet_(ss, APP.AUDIT_SHEET, APP.AUDIT_HEADERS);
  ensureSheet_(ss, APP.ROSTER_SHEET, APP.ROSTER_HEADERS);
  var s1 = ss.getSheetByName('Sheet1'); if (s1 && ss.getSheets().length > 1) ss.deleteSheet(s1);
  if (!p.getProperty('VERIFY_SECRET')) p.setProperty('VERIFY_SECRET', Utilities.getUuid() + Utilities.getUuid());
  syncCurriculum();
  removeTestData();
  if (!appUrl_()) console.warn('PUBLIC_URL Script Property is not set: e-mails and QR codes will carry the verification code only (no link).');
  folderPath_(['PDFs']);
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'processEmailQueue'; });
  if (!has) ScriptApp.newTrigger('processEmailQueue').timeBased().everyMinutes(15).create();
  clearConfigCache_();
  console.log('Setup complete.\nSpreadsheet: ' + ss.getUrl() + '\nDrive folder: ' + root.getUrl() + '\nGOOGLE_CLIENT_ID: ' + prop_('GOOGLE_CLIENT_ID', APP.DEFAULT_GOOGLE_CLIENT_ID) +
    '\nPUBLIC_URL: ' + (appUrl_() || '(not set)'));
}

/**
 * One-time cleanup of the retired test-account feature (safe to run any time; setup() also calls it):
 * deletes the TEST_ACCOUNTS Script Property, every test registration row (Test = TEST, ID TEST-..., or
 * number ending -T001...), their PDFs, and the old "Test" column header.
 */
function removeTestData() {
  var p = props_(), removed = 0;
  if (p.getProperty('TEST_ACCOUNTS') !== null) p.deleteProperty('TEST_ACCOUNTS');
  var id = p.getProperty('SPREADSHEET_ID');
  if (id) {
    var sh = SpreadsheetApp.openById(id).getSheetByName(APP.REG_SHEET);
    if (sh && sh.getLastRow() >= 1) {
      var lastCol = Math.max(sh.getLastColumn(), 20), vals = sh.getRange(1, 1, sh.getLastRow(), lastCol).getValues();
      for (var i = vals.length - 1; i >= 1; i--) {
        var r = vals[i];
        var isTest = String(r[19] || '').toUpperCase() === 'TEST' || /^TEST-/i.test(String(r[3] || '')) || /-T\d+$/.test(String(r[0] || ''));
        if (!isTest) continue;
        if (r[15]) { try { DriveApp.getFileById(String(r[15])).setTrashed(true); } catch (e) { } }
        sh.deleteRow(i + 1);
        removed++;
      }
      if (String(vals[0][19] || '') === 'Test') sh.getRange(1, 20, 1, 1).setValues([['']]);
    }
    if (removed) audit_('system', 'remove-test-data', '', removed + ' test registration(s) deleted');
  }
  console.log('Test data removed: ' + removed + ' row(s); TEST_ACCOUNTS property deleted.');
  return removed;
}

/** Subject IDs taken out of the curriculum: syncCurriculum() sets their Active cell to FALSE (the row is kept). */
var RETIRED_SUBJECT_IDS = []; // E3-EEE-03 Joy of Computing was reactivated; do not retire it again

/**
 * Copies subject changes from the bundled curriculum (this Code.gs) into the Curriculum sheet, which is
 * what the live app reads. Rows are matched by Year + Department + Subject ID: code, name, credits, type,
 * offered-by, NPTEL and elective are updated when they differ; subjects missing from the sheet are added.
 * Rows listed in RETIRED_SUBJECT_IDS are switched off (Active = FALSE). Otherwise the Active column and any
 * extra rows you added by hand are left alone. Safe to run any time.
 */
function syncCurriculum() {
  var sh = sheet_(APP.CUR_SHEET), n = APP.CUR_HEADERS.length, last = sh.getLastRow();
  var vals = last >= 2 ? sh.getRange(2, 1, last - 1, n).getValues() : [];
  var seen = {}, changed = [], added = [], retired = [];
  vals.forEach(function (r, i) {
    var y = String(r[0]).trim(), d = String(r[1]).trim().toUpperCase(), sid = String(r[2]).trim();
    seen[y + '|' + d + '|' + sid] = true;
    if (RETIRED_SUBJECT_IDS.indexOf(sid) >= 0) {
      if (String(r[10]).toUpperCase() !== 'FALSE') { sh.getRange(i + 2, 11, 1, 1).setValues([[false]]); retired.push(sid + ': ' + r[4] + ' (now inactive)'); }
      return;
    }
    var list = (Core.CURRICULUM[y] || {})[d] || [], s = null;
    for (var k = 0; k < list.length; k++) if (list[k].id === sid) s = list[k];
    if (!s) return;
    var want = [s.code, s.name, s.credits, s.type, s.offeredBy || '', !!s.nptel, !!s.elective];
    var have = [String(r[3]).trim(), String(r[4]).trim(), Number(r[5]) || 0, String(r[6]).trim(), String(r[7] || ''), String(r[8]).toUpperCase() === 'TRUE', String(r[9]).toUpperCase() === 'TRUE'];
    if (JSON.stringify(want) === JSON.stringify(have)) return;
    sh.getRange(i + 2, 4, 1, 7).setValues([want]);
    changed.push(sid + ': ' + have[1] + ' -> ' + s.name + ' (' + s.code + ')');
  });
  Object.keys(Core.CURRICULUM).forEach(function (y) {
    Object.keys(Core.CURRICULUM[y]).forEach(function (d) {
      Core.CURRICULUM[y][d].forEach(function (s) {
        if (seen[y + '|' + d + '|' + s.id]) return;
        sh.appendRow([y, d, s.id, s.code, s.name, s.credits, s.type, s.offeredBy || '', !!s.nptel, !!s.elective, true]);
        added.push(s.id + ': ' + s.name);
      });
    });
  });
  clearConfigCache_();
  var all = changed.concat(added, retired);
  if (all.length) audit_('system', 'sync-curriculum', '', all.join('; ').slice(0, 2000));
  console.log('Curriculum synced. Updated ' + changed.length + ', added ' + added.length + ', deactivated ' + retired.length + '.\n' + all.join('\n'));
  return { updated: changed, added: added, deactivated: retired };
}

/** Optional check: builds a sample PDF into the Drive folder so you can see the letterhead. */
function selfTest() {
  var g = { regId: Core.formatRegId('CSE', 'E3', 0), termKey: Core.ACADEMIC.termKey, createdAt: new Date().toISOString(), email: 'o220000@' + Core.DOMAIN,
    studentId: 'O220000', name: 'SAMPLE STUDENT', mobile: '9876543210', year: 'E3', dept: 'CSE', status: ACTIVE,
    subjects: Core.CURRICULUM.E3.CSE.map(function (s) { return { code: s.code, name: s.name, credits: s.credits }; }) };
  g.totalCredits = Core.sumCredits(g.subjects);
  g.verifyCode = sign_(g);
  var f = folderPath_([]).createFile(buildPdf_(g).setName('SELF-TEST sample registration.pdf'));
  console.log(JSON.stringify({ spreadsheet: !!prop_('SPREADSHEET_ID', ''), clientId: !!prop_('GOOGLE_CLIENT_ID', ''), mailQuota: MailApp.getRemainingDailyQuota(), samplePdf: f.getUrl() }, null, 2));
}
