// =====================================================================================
//  SERVER  (runs as dataongole@gmail.com; every request is re-checked here)
// =====================================================================================
var APP = {
  ROOT: 'RGUKT Ongole Semester Registration',
  SPREADSHEET_TITLE: 'RGUKT Ongole Semester Registration - Data',
  DEFAULT_APP_URL: 'https://chan424.github.io/rgukt-ongole-semester-registration/',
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
};
var ACTIVE = 'Registered';

function props_() { return PropertiesService.getScriptProperties(); }
function prop_(k, d) { var v = props_().getProperty(k); return v === null || v === '' ? d : v; }
function appUrl_() { var u = prop_('APP_URL', APP.DEFAULT_APP_URL); return /\/$/.test(u) ? u : u + '/'; }

// ---------------------------------- HTTP ------------------------------------------
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === 'verify') return json_(safe_(function () { return verify_(p); }));
  return json_({ ok: true, service: 'rgukt-ongole-semester-registration', term: Core.ACADEMIC.termKey, time: new Date().toISOString() });
}

function doPost(e) {
  return json_(safe_(function () {
    var body = {};
    try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (x) { throw fail_('BAD_REQUEST', 'Malformed request.'); }
    var a = String(body.action || '');
    if (a === 'config') return config_();
    if (a === 'verify') return verify_(body);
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
    if (!e.code) console.error(e && e.stack || e);
    return { ok: false, code: e.code || 'SERVER', fields: e.fields || null, error: e.code ? e.message : 'Something went wrong on the server. Please try again in a minute.' };
  }
}
function need_(role, r) { if (role.role !== r) throw fail_('FORBIDDEN', 'You do not have access to this action.'); }
function needAdmin_(role) { if (role.role !== 'super' && role.role !== 'hod') throw fail_('FORBIDDEN', 'Dashboard access is limited to the Dean office and HoDs.'); }

// ---------------------------------- Auth -------------------------------------------
function verifyIdToken_(tok) {
  if (!tok || typeof tok !== 'string' || tok.length > 4096) throw fail_('AUTH', 'Please sign in with Google again.');
  var cid = prop_('GOOGLE_CLIENT_ID', '');
  if (!cid) throw fail_('CONFIG', 'Backend is not configured yet (GOOGLE_CLIENT_ID missing).');
  var cache = CacheService.getScriptCache();
  var key = 'tok:' + hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, tok));
  var hit = cache.get(key);
  if (hit) return JSON.parse(hit);
  var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(tok), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw fail_('AUTH', 'Your sign-in has expired. Please sign in again.');
  var p = JSON.parse(res.getContentText());
  var now = Math.floor(Date.now() / 1000);
  if (p.aud !== cid) throw fail_('AUTH', 'Sign-in was issued for a different app.');
  if (p.iss !== 'accounts.google.com' && p.iss !== 'https://accounts.google.com') throw fail_('AUTH', 'Invalid sign-in issuer.');
  if (String(p.email_verified) !== 'true') throw fail_('AUTH', 'Your Google email is not verified.');
  if (String(p.hd || '').toLowerCase() !== Core.DOMAIN) throw fail_('FORBIDDEN', 'Please sign in with your @' + Core.DOMAIN + ' account.');
  if (Number(p.exp) < now) throw fail_('AUTH', 'Your sign-in has expired. Please sign in again.');
  var user = { email: String(p.email).toLowerCase(), name: p.name || '', picture: p.picture || '' };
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
  if (!id) throw fail_('CONFIG', 'Backend is not set up yet. Run setup() in the Apps Script editor.');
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
    g.emailStatus || '', g.updatedAt ? new Date(g.updatedAt) : '', g.updatedBy || ''];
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
function audit_(actor, action, regId, details) {
  sheet_(APP.AUDIT_SHEET).appendRow([new Date(), actor, action, regId || '', typeof details === 'string' ? details : JSON.stringify(details)]);
}

function curriculum_() {
  var c = CacheService.getScriptCache(), hit = c.get('curriculum');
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
  c.put('curriculum', JSON.stringify(out), 300);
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
function config_() { return { term: Core.ACADEMIC, settings: settings_(), curriculum: curriculum_() }; }

function verify_(p) {
  var id = String(p.regId || p.id || '').slice(0, 64), code = String(p.code || p.c || '').toUpperCase().slice(0, 16);
  rateLimit_('public', 'verify', 120, 60);
  var g = allRegs_().filter(function (x) { return x.regId === id; })[0];
  if (!g || !code || g.verifyCode !== code) return { valid: false };
  return { valid: g.status === ACTIVE, status: g.status, regId: g.regId, studentId: g.studentId, name: g.name, year: g.year,
    dept: g.dept, totalCredits: g.totalCredits, subjects: g.subjects.map(function (s) { return s.code; }), createdAt: g.createdAt, updatedAt: g.updatedAt };
}

// ---------------------------------- Student ----------------------------------------
function me_(user, role) {
  var out = { email: user.email, name: user.name, picture: user.picture, role: role.role, depts: role.depts, settings: settings_() };
  if (role.role === 'student') {
    out.identity = Core.parseStudentEmail(user.email, curriculum_());
    out.registration = publicReg_(activeRegFor_(user.email));
  }
  return out;
}
function publicReg_(g) { if (!g) return null; var o = JSON.parse(JSON.stringify(g)); delete o._row; delete o.pdfFileId; return o; }

function register_(user, body) {
  rateLimit_(user.email, 'register', APP.REGISTER_PER_10MIN, 600);
  var st = settings_();
  if (!st.isOpenNow) throw fail_('CLOSED', 'Registration is closed right now. Please contact the Dean office.');
  var cur = curriculum_();
  var who = Core.parseStudentEmail(user.email, cur);
  var v = Core.validateRegistration(body.registration || {}, who, cur);
  if (!v.ok) { var e = fail_('INVALID', 'Please correct the highlighted fields.'); e.fields = v.errors; throw e; }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) throw fail_('BUSY', 'Many students are registering right now. Please press Submit again.');
  var g;
  try {
    var regs = allRegs_();
    var dup = regs.filter(function (x) { return x.email === user.email && x.termKey === Core.ACADEMIC.termKey && x.status === ACTIVE; })[0];
    if (dup) throw fail_('DUPLICATE', 'You have already registered for ' + Core.ACADEMIC.semesterLabel + ' (' + dup.regId + ').');
    var seq = regs.filter(function (x) { return x.termKey === Core.ACADEMIC.termKey && x.dept === v.value.dept && x.year === who.yearCode; }).length + 1;
    g = {
      regId: Core.formatRegId(v.value.dept, who.yearCode, seq), createdAt: new Date().toISOString(), email: user.email,
      studentId: who.id, name: v.value.name, mobile: v.value.mobile, year: who.yearCode, dept: v.value.dept,
      termKey: Core.ACADEMIC.termKey, subjects: v.value.subjects.map(function (s) { return { code: s.code, name: s.name, credits: s.credits }; }),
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
function verifyUrl_(g) { return appUrl_() + '#/verify/' + encodeURIComponent(g.regId) + '?c=' + g.verifyCode; }
function buildPdf_(g) {
  var url = verifyUrl_(g);
  var html = Core.registrationHtml(g, { logoDataUri: Core.LOGO_DATA_URI, qrDataUri: Core.qrDataUri(url, 3), verifyUrl: url });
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
      htmlBody: mailHtml_(g), body: mailText_(g), name: 'RGUKT Ongole - Dean Office (Academics)', attachments: [pdf] });
    g.emailStatus = 'Sent ' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd MMM yyyy, hh:mm a');
  } catch (e) { g.emailStatus = 'Queued (' + String(e.message || e).slice(0, 60) + ')'; }
  writeReg_(g);
}
function esc_(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function mailText_(g) {
  return 'Dear ' + g.name + ',\n\nYour registration for ' + Core.ACADEMIC.semesterLabel + ', ' + Core.ACADEMIC.ayLabel + ' is confirmed.\n' +
    'Registration No: ' + g.regId + '\nSubjects: ' + g.subjects.length + ' | Total credits: ' + g.totalCredits +
    '\n\nYour registration form (PDF) is attached. Print it and submit the hard copy to the Office of the Head of the Department.\n' +
    'Verify: ' + verifyUrl_(g) + '\n\n- Dean Office (Academics), RGUKT Ongole';
}
function mailHtml_(g) {
  var dept = Core.deptByCode(g.dept), rows = g.subjects.map(function (s, i) {
    return '<tr><td style="padding:6px 8px;border-bottom:1px solid #eee3d3;color:#6b6457">' + (i + 1) + '</td><td style="padding:6px 8px;border-bottom:1px solid #eee3d3;font-family:Menlo,Consolas,monospace;font-size:12px">' + esc_(s.code) +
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
    '<p style="margin:0 0 18px;color:#6b6457;font-size:12px">Verification code <b>' + esc_(g.verifyCode) + '</b> &middot; <a style="color:#15524b" href="' + verifyUrl_(g) + '">Verify this registration</a> &middot; <a style="color:#15524b" href="' + appUrl_() + '#/my">Open my registration</a></p>' +
    '<p style="margin:0;color:#6b6457;font-size:12px">This is an automated message from the RGUKT Ongole semester registration portal. Please do not reply.</p>' +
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
function adminPdf_(role, b) { var g = scopedReg_(role, b.regId); return { fileName: g.regId + '.pdf', pdfBase64: Utilities.base64Encode(pdfOf_(g).getBytes()) }; }
function adminZip_(role, b) {
  var ids = (b.regIds || []).slice(0, APP.MAX_ZIP);
  var blobs = ids.map(function (id) { return pdfOf_(scopedReg_(role, id)); });
  if (!blobs.length) throw fail_('INVALID', 'Choose at least one registration.');
  var zip = Utilities.zip(blobs, 'registrations.zip');
  return { fileName: 'RGUKT-Ongole-' + Core.ACADEMIC.termKey + '-registrations.zip', zipBase64: Utilities.base64Encode(zip.getBytes()) };
}
function adminUpdate_(role, b) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var g = findReg_(b.regId), before = JSON.stringify({ name: g.name, mobile: g.mobile, dept: g.dept, subjects: g.subjects.map(function (s) { return s.code; }), status: g.status });
    var cur = curriculum_(), who = Core.parseStudentEmail(g.email, cur), p = b.patch || {};
    var subjectIds = p.subjectIds;
    if (!subjectIds) { // keep current subjects (match by code within the (possibly new) department)
      var codes = g.subjects.map(function (s) { return s.code + '|' + s.name; });
      subjectIds = Core.subjectsFor(cur, who.yearCode, p.dept || g.dept).filter(function (s) { return codes.indexOf(s.code + '|' + s.name) >= 0; }).map(function (s) { return s.id; });
    }
    var v = Core.validateRegistration({ dept: p.dept || g.dept, name: p.name != null ? p.name : g.name, mobile: p.mobile != null ? p.mobile : g.mobile, subjectIds: subjectIds, declaration: true }, who, cur);
    if (!v.ok) { var e = fail_('INVALID', Object.keys(v.errors).map(function (k) { return v.errors[k]; }).join(' ')); throw e; }
    g.name = v.value.name; g.mobile = v.value.mobile; g.dept = v.value.dept;
    g.subjects = v.value.subjects.map(function (s) { return { code: s.code, name: s.name, credits: s.credits }; });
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
    ['announcement', String(s.announcement || '').slice(0, 500)], ['announcementTone', ['info', 'warn', 'success'].indexOf(s.tone) >= 0 ? s.tone : 'info']];
  sh.getRange(2, 1, vals.length, 2).setValues(vals);
  audit_(role.email, 'settings', '', vals);
  return { settings: settings_() };
}
function adminRoster_(role, b) {
  var rows = (b.rows || []).slice(0, 20000).map(function (r) { return [String(r.studentId || '').trim().toUpperCase(), String(r.name || '').slice(0, 100), String(r.year || '').toUpperCase(), String(r.dept || '').toUpperCase()]; })
    .filter(function (r) { return /^[OSNR]\d{2}\d+$/.test(r[0]); });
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
/** Run once from the editor (as dataongole@gmail.com). Safe to run again. */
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
  folderPath_(['PDFs']);
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'processEmailQueue'; });
  if (!has) ScriptApp.newTrigger('processEmailQueue').timeBased().everyMinutes(15).create();
  CacheService.getScriptCache().remove('curriculum');
  console.log('Setup complete.\nSpreadsheet: ' + ss.getUrl() + '\nDrive folder: ' + root.getUrl() + '\nGOOGLE_CLIENT_ID set: ' + !!p.getProperty('GOOGLE_CLIENT_ID'));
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
