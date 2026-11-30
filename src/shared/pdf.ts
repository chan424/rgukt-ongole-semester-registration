/**
 * HTML for the official registration form. Deliberately "old-school" (tables + simple CSS)
 * because Google Apps Script's HTML->PDF converter ignores flexbox/grid. The same markup is
 * used for the in-browser preview / print and for the PDF the backend emails to the student.
 */
import {
  ACADEMIC,
  DECLARATION,
  HARD_COPY_NOTE,
  INSTRUCTIONS,
  LETTERHEAD,
  YEAR_LABEL,
  deptByCode,
  type YearCode,
} from './core';

export interface RegSubject {
  code: string;
  name: string;
  credits: number;
}
export interface RegistrationRecord {
  regId: string;
  termKey: string;
  createdAt: string; // ISO
  updatedAt?: string;
  email: string;
  studentId: string;
  name: string;
  mobile: string;
  year: string; // E2..E4
  dept: string;
  subjects: RegSubject[];
  totalCredits: number;
  status: string;
  verifyCode: string;
  emailStatus?: string;
  pdfFileId?: string;
  test?: boolean; // record created by an allow-listed test account
}

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function fmtDateTime(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  // Always Indian Standard Time, regardless of the machine rendering the PDF.
  const ist = new Date(d.getTime() + 330 * 60000);
  const p = (n: number) => String(n).padStart(2, '0');
  const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][ist.getUTCMonth()];
  let h = ist.getUTCHours();
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${p(ist.getUTCDate())} ${mon} ${ist.getUTCFullYear()}, ${p(h)}:${p(ist.getUTCMinutes())} ${ap} IST`;
}
const fmtCredits = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export function registrationHtml(
  r: RegistrationRecord,
  opts: { logoDataUri: string; qrDataUri: string; verifyUrl: string; preview?: boolean },
): string {
  const dept = deptByCode(r.dept);
  const year = YEAR_LABEL[r.year as YearCode] || r.year;
  const rows = r.subjects
    .map(
      (s, i) => `<tr><td class="c">${i + 1}</td><td class="c mono">${esc(s.code)}</td><td>${esc(s.name)}</td><td class="c">${fmtCredits(Number(s.credits))}</td></tr>`,
    )
    .join('');
  const ins = INSTRUCTIONS.map((t, i) => `<p class="ins">${i + 1}. ${esc(t)}</p>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(r.regId)} - Semester Registration</title>
<style>
  @page { size: A4; margin: 14mm 14mm 12mm 14mm; }
  body { font-family: 'Times New Roman', Times, Georgia, serif; color: #1b1b1b; font-size: 11.5pt; margin: 0; }
  table { border-collapse: collapse; }
  .head td { vertical-align: middle; }
  .uni { font-size: 15.5pt; font-weight: bold; letter-spacing: .2px; margin: 0 0 4px 0; }
  .sub { font-size: 11pt; margin: 2px 0; }
  .rule { border-top: 2px solid #7a1f1f; border-bottom: 1px solid #7a1f1f; height: 2px; margin: 8px 0 10px 0; }
  .title { text-align: center; font-weight: bold; font-size: 14pt; margin: 6px 0 12px 0; letter-spacing: .3px; }
  .meta td { padding: 3px 2px; font-size: 11pt; }
  .meta b { letter-spacing: .3px; }
  .subs { width: 100%; margin-top: 10px; border: 1px solid #8a8a8a; }
  .subs th, .subs td { border: 1px solid #b9b9b9; padding: 5px 6px; font-size: 10.5pt; }
  .subs th { background: #f1ece2; font-weight: bold; }
  .subs .cap { text-align: center; font-weight: bold; font-size: 12pt; padding: 7px; background: #faf7f1; }
  .subs .tot td { font-weight: bold; background: #f6f1e7; }
  .c { text-align: center; }
  .mono { font-family: 'Courier New', Courier, monospace; font-size: 10pt; }
  h4 { margin: 14px 0 4px 0; font-size: 11.5pt; }
  .ins { margin: 3px 0; font-size: 10pt; line-height: 1.35; }
  .note { margin: 6px 0; font-size: 10pt; }
  .decl { font-size: 10pt; line-height: 1.35; margin: 3px 0; }
  .foot td { vertical-align: top; }
  .stamp { border: 3px double #1d5b52; color: #1d5b52; padding: 6px 12px; text-align: center; width: 230px; }
  .stamp .big { font-size: 13pt; font-weight: bold; letter-spacing: 1.5px; }
  .stamp .sm { font-size: 8.5pt; margin-top: 2px; }
  .sig { font-size: 9.5pt; color: #333; padding-top: 26px; }
  .tiny { font-size: 8pt; color: #555; }
  @media screen { body { padding: 18px 22px; max-width: 820px; margin: 0 auto; } }
  .testrec { color: #fff; background: #b4232a; font-size: 10.5pt; font-weight: bold; text-align: center; padding: 5px; margin-bottom: 6px; letter-spacing: .5px; }
  .preview { color: #b4532a; font-size: 9pt; text-align: center; border: 1px dashed #b4532a; padding: 3px; margin-bottom: 6px; }
</style></head><body>
${opts.preview ? '<div class="preview">PREVIEW / DEMO COPY - generated from sample data, not an official registration.</div>' : ''}
${r.test ? '<div class="testrec">TEST RECORD &middot; created by a test account &middot; NOT A VALID STUDENT REGISTRATION</div>' : ''}
<table class="head" width="100%"><tr>
  <td width="96" style="text-align:left"><img src="${esc(opts.logoDataUri)}" width="90" alt="RGUKT"></td>
  <td style="text-align:center">
    <div class="uni">${esc(LETTERHEAD.university)}</div>
    <div class="sub">${esc(LETTERHEAD.act)}</div>
    <div class="sub">${esc(LETTERHEAD.campus)}</div>
    <div class="sub">${esc(LETTERHEAD.address)}</div>
  </td>
  <td width="40"></td>
</tr></table>
<div class="rule"></div>
<div class="title">STUDENT REGISTRATION FORM FOR ${ACADEMIC.semesterLabel}, AY ${ACADEMIC.ayShort}</div>
<table class="meta" width="100%">
  <tr><td width="50%"><b>ID:</b> ${esc(r.studentId)}</td><td><b>NAME:</b> ${esc(r.name)}</td></tr>
  <tr><td><b>BRANCH:</b> ${esc(dept ? dept.short : r.dept)}</td><td><b>YEAR:</b> ${esc(year)}</td></tr>
  <tr><td><b>MOBILE:</b> ${esc(r.mobile)}</td><td><b>EMAIL:</b> ${esc(r.email)}</td></tr>
  <tr><td><b>REG. NO:</b> <span class="mono">${esc(r.regId)}</span></td><td><b>REGISTERED ON:</b> ${esc(fmtDateTime(r.createdAt))}</td></tr>
</table>
<table class="subs">
  <tr><td class="cap" colspan="4">SUBJECTS REGISTERED FOR THE ${ACADEMIC.semesterLabel}, ${ACADEMIC.ayShort}</td></tr>
  <tr><th width="8%">SNO</th><th width="20%">SUBCODE</th><th>SUBNAME</th><th width="12%">CREDITS</th></tr>
  ${rows}
  <tr class="tot"><td colspan="3" style="text-align:right">TOTAL CREDITS REGISTERED</td><td class="c">${fmtCredits(Number(r.totalCredits))}</td></tr>
</table>
<h4>General Instruction for Students:</h4>
${ins}
<p class="note">Note:- ${esc(HARD_COPY_NOTE)}</p>
<h4>Declaration:</h4>
<p class="decl">${esc(DECLARATION)}</p>
<p class="decl">&#9745; Accepted online by the student at the time of registration (${esc(fmtDateTime(r.createdAt))}).</p>
<table class="foot" width="100%" style="margin-top:14px"><tr>
  <td width="96"><img src="${esc(opts.qrDataUri)}" width="88" height="88" alt="QR"></td>
  <td style="padding-left:8px">
    <div class="tiny"><b>Verification code:</b> <span class="mono">${esc(r.verifyCode)}</span></div>
    ${opts.verifyUrl
      ? `<div class="tiny">Scan the QR or open the link below to verify this registration:</div>
    <div class="tiny mono">${esc(opts.verifyUrl)}</div>`
      : '<div class="tiny">Verify this registration on the semester registration portal (Verify a form) with the number and code above.</div>'}
    <div class="sig">Signature of the Student: ____________________</div>
  </td>
  <td width="250" style="text-align:right">
    <table align="right"><tr><td class="stamp">
      <div class="big">VERIFIED BY</div>
      <div class="big">DEAN OFFICE</div>
      <div class="sm">Dean of Academics &middot; RGUKT Ongole</div>
      <div class="sm">${esc(ACADEMIC.semesterLabel)} &middot; AY ${esc(ACADEMIC.ayShort)}</div>
      <div class="sm">Ref: ${esc(r.regId)}</div>
    </td></tr></table>
  </td>
</tr></table>
<p class="tiny" style="margin-top:10px;text-align:center">This is a system-generated registration form of RGUKT Ongole (${esc(LETTERHEAD.web)}). Any alteration renders it invalid.</p>
</body></html>`;
}
