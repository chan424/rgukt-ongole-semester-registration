import { useCallback, useEffect, useMemo, useState } from 'react';
import { useApp } from '../App';
import { ACADEMIC, DEPARTMENTS, allSubjectsForDept, departmentsOffering, deptByCode, subjectYearOf, subjectsByYearForDept, subjectsFor, sumCredits, type YearCode } from '../shared/core';
import { api } from '../lib/api';
import { downloadBase64, downloadBlob, downloadXlsx, readSheet, toCsv } from '../lib/files';
import { PREVIEW } from '../lib/env';
import { ApiError, type AdminData, type AuditEntry, type RegistrationRecord, type RosterRow, type Settings } from '../lib/types';
import { Icon, Spinner } from '../components/Icon';
import { Banner, Drawer, FormPreview, Modal, useToast } from '../components/ui';
import { Denied, Loading, NeedSignIn } from './Gates';
import { fmtDay } from './Landing';

const YEARS: YearCode[] = ['E2', 'E3', 'E4'];
const istDay = (iso: string) => new Date(new Date(iso).getTime() + 330 * 60000).toISOString().slice(0, 10);
const fmtIst = (iso: string) => (iso ? new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
const short = (d: string) => deptByCode(d)?.short || d;

export function AdminPage() {
  const { session, me, handleError } = useApp();
  const [data, setData] = useState<AdminData | null>(null);
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(false);
  const load = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    try { setData(await api.adminData(session)); } catch (e) { handleError(e); } finally { setLoading(false); }
  }, [session, handleError]);
  useEffect(() => { if (me && (me.role === 'super' || me.role === 'hod')) load(); }, [me, load]);

  if (!session) return <NeedSignIn />;
  if (!me) return <Loading />;
  if (me.role === 'rejected') return <Denied />;
  if (me.role === 'student') { location.hash = '/register'; return null; }
  if (!data) return <Loading label="Loading dashboard" />;
  const isSuper = data.role === 'super';
  const scope = isSuper ? 'All departments' : data.depts.map(short).join(' + ');
  const tabs: [string, string][] = [['overview', 'Overview'], ['regs', `Registrations (${data.regs.filter((r) => r.status === 'Registered').length})`], ['roster', 'Roster & pending']];
  if (isSuper) tabs.push(['settings', 'Window & notice'], ['audit', 'Audit log']);
  return (
    <div className="wrap">
      <div className="dash-head">
        <div>
          <div className="eyebrow">{isSuper ? 'Dean office · super admin' : `Head of Department · ${scope}`}</div>
          <h1 style={{ fontSize: 'clamp(1.8rem,3.4vw,2.5rem)', marginTop: 6 }}>{isSuper ? 'Registration dashboard' : `${scope} registrations`}</h1>
          <div className="status-row" style={{ marginTop: 10 }}>
            <span className="pill teal">{ACADEMIC.semesterLabel} · {ACADEMIC.ayLabel}</span>
            <span className="pill">{scope}</span>
            {data.settings.isOpenNow ? <span className="pill ok"><span className="dot live" /> Open{data.settings.closesAt ? ` · closes ${fmtDay(data.settings.closesAt)}` : ''}</span> : <span className="pill bad"><span className="dot" /> Closed</span>}
            {isSuper && data.mailQuota !== undefined && <span className="pill" title="Apps Script daily e-mail quota left">✉ {data.mailQuota} e-mails left today</span>}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn ghost sm" onClick={load} disabled={loading}>{loading ? <Spinner /> : <Icon name="refresh" />} Refresh</button>
          <ExportMenu data={data} />
        </div>
      </div>
      {PREVIEW && <Banner tone="warn" className="">Preview dashboard with <b>sample data</b> (fictional students). Changes are saved only in this browser.</Banner>}
      <div className="tabs" role="tablist" style={{ marginTop: 16 }}>
        {tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {tab === 'overview' && <Overview data={data} />}
      {tab === 'regs' && <RegsTab data={data} reload={load} />}
      {tab === 'roster' && <RosterTab data={data} reload={load} />}
      {tab === 'settings' && isSuper && <SettingsTab data={data} reload={load} />}
      {tab === 'audit' && isSuper && <AuditTab />}
    </div>
  );
}

// ------------------------------------------------------------------ exports
function exportRows(regs: RegistrationRecord[]) {
  return regs.map((r) => ({
    'Registration ID': r.regId, 'Registered (IST)': fmtIst(r.createdAt), 'Student ID': r.studentId, Name: r.name, Email: r.email, Mobile: r.mobile,
    Year: r.year, Department: short(r.dept), Semester: `${ACADEMIC.semesterLabel} ${ACADEMIC.ayShort}`, 'Subject codes': r.subjects.map((s) => s.code).join(', '),
    Subjects: r.subjects.length, 'Total credits': r.totalCredits, Status: r.status, 'E-mail': r.emailStatus || '', 'Updated (IST)': fmtIst(r.updatedAt || ''), 'Verify code': r.verifyCode,
  }));
}
function summaryRows(data: AdminData) {
  const out: Record<string, unknown>[] = [];
  for (const y of YEARS) for (const d of DEPARTMENTS) {
    const regs = data.regs.filter((r) => r.status === 'Registered' && r.year === y && r.dept === d.code);
    const roster = data.roster.filter((r) => r.year === y && r.dept === d.code).length;
    if (!regs.length && !roster && !subjectsFor(data.curriculum, y, d.code).length) continue;
    if (data.role !== 'super' && !data.depts.includes(d.code)) continue;
    out.push({ Year: y, Department: d.short, Registered: regs.length, 'On roster': roster || '', Pending: roster ? Math.max(0, roster - regs.length) : '', 'Avg credits': regs.length ? Math.round((regs.reduce((a, r) => a + r.totalCredits, 0) / regs.length) * 10) / 10 : '' });
  }
  return out;
}
function pendingRows(data: AdminData) {
  const done = new Set(data.regs.filter((r) => r.status === 'Registered').map((r) => r.studentId));
  return data.roster.filter((r) => !done.has(r.studentId)).map((r) => ({ 'Student ID': r.studentId, Name: r.name, Year: r.year, Department: short(r.dept), Email: `${r.studentId.toLowerCase()}@rguktong.ac.in` }));
}
function ExportMenu({ data }: { data: AdminData }) {
  const [busy, setBusy] = useState(false);
  const stamp = new Date().toISOString().slice(0, 10);
  const scope = data.role === 'super' ? 'ALL' : data.depts.join('-');
  const active = data.regs.filter((r) => r.status === 'Registered');
  async function xlsx() {
    setBusy(true);
    try {
      const sheets: Record<string, Record<string, unknown>[]> = {
        Registrations: exportRows(data.regs),
        'Subject-wise': active.flatMap((r) => r.subjects.map((s) => ({ 'Registration ID': r.regId, 'Student ID': r.studentId, Name: r.name, Year: r.year, Department: short(r.dept), 'Subject year': subjectYearOf(s, r.year, data.curriculum, r.dept), Code: s.code, Subject: s.name, Credits: s.credits }))),
        Summary: summaryRows(data),
      };
      const p = pendingRows(data);
      if (p.length) sheets.Pending = p;
      await downloadXlsx(sheets, `RGUKT-Ongole-${ACADEMIC.termKey}-registrations-${scope}-${stamp}.xlsx`);
    } finally { setBusy(false); }
  }
  return (
    <>
      <button className="btn sm" onClick={xlsx} disabled={busy}>{busy ? <Spinner /> : <Icon name="download" />} Excel</button>
      <button className="btn ghost sm" onClick={() => downloadBlob(new Blob([toCsv(exportRows(data.regs))], { type: 'text/csv;charset=utf-8' }), `RGUKT-Ongole-${ACADEMIC.termKey}-registrations-${scope}-${stamp}.csv`)}>CSV</button>
    </>
  );
}

// ------------------------------------------------------------------ overview
function HBars({ rows, tone = '' }: { rows: { k: string; v: number; sub?: string }[]; tone?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.v));
  return (
    <div>
      {rows.map((r, i) => (
        <div className="hbar" key={r.k}>
          <span>{r.k}</span>
          <div className="track"><div className={`fill ${tone}`} style={{ width: `${(r.v / max) * 100}%`, animationDelay: `${i * 70}ms` }} /></div>
          <span className="v">{r.v}{r.sub ? <small className="faint"> {r.sub}</small> : null}</span>
        </div>
      ))}
    </div>
  );
}
function Columns({ rows, teal }: { rows: { k: string; v: number }[]; teal?: boolean }) {
  const max = Math.max(1, ...rows.map((r) => r.v));
  return (
    <div className="cols" role="img" aria-label={rows.map((r) => `${r.k}: ${r.v}`).join(', ')}>
      {rows.map((r, i) => (
        <div className="c" key={r.k}>
          <div className={`b ${teal ? 'teal' : ''}`} data-v={r.v} style={{ height: `${Math.max(2, (r.v / max) * 100)}%`, ['--i' as string]: i }} />
          <span className="x">{r.k}</span>
        </div>
      ))}
    </div>
  );
}
function Overview({ data }: { data: AdminData }) {
  const regs = data.regs.filter((r) => r.status === 'Registered');
  const today = istDay(new Date().toISOString());
  const todayN = regs.filter((r) => istDay(r.createdAt) === today).length;
  const avg = regs.length ? Math.round((regs.reduce((a, r) => a + r.totalCredits, 0) / regs.length) * 10) / 10 : 0;
  const pending = pendingRows(data).length;
  const depts = DEPARTMENTS.filter((d) => data.role === 'super' || data.depts.includes(d.code));
  const days = Array.from({ length: 14 }, (_, i) => istDay(new Date(Date.now() - (13 - i) * 86400000).toISOString()));
  const byDay = days.map((d) => ({ k: d.slice(8) + '/' + d.slice(5, 7), v: regs.filter((r) => istDay(r.createdAt) === d).length }));
  const buckets = new Map<number, number>();
  regs.forEach((r) => { const b = Math.floor(r.totalCredits / 2) * 2; buckets.set(b, (buckets.get(b) || 0) + 1); });
  const credits = [...buckets.entries()].sort((a, b) => a[0] - b[0]).map(([k, v]) => ({ k: `${k}-${k + 1.5}`, v }));
  const kpis = [
    { l: 'Registered', v: regs.length, f: data.roster.length ? `of ${data.roster.length} on roster` : `${ACADEMIC.semesterLabel} · ${ACADEMIC.ayShort}`, accent: true },
    { l: 'Today', v: todayN, f: 'since midnight IST' },
    { l: 'Pending', v: data.roster.length ? pending : '—', f: data.roster.length ? 'on roster, not yet registered' : 'upload a roster to track' },
    { l: 'Average credits', v: avg || '—', f: `${regs.filter((r) => r.subjects.length < (subjectsFor(data.curriculum, r.year, r.dept).length || 0)).length} dropped a subject` },
  ];
  return (
    <>
      <div className="kpis">
        {kpis.map((k, i) => (
          <div className={`card kpi ${k.accent ? 'accent' : ''}`} key={k.l} style={{ ['--i' as string]: i }}>
            <div className="lbl">{k.l}</div>
            <div className="val">{k.v}</div>
            <div className="foot">{k.f}</div>
          </div>
        ))}
      </div>
      <div className="charts">
        <div className="card chart">
          <h3>By year</h3>
          <HBars rows={YEARS.map((y) => ({ k: y, v: regs.filter((r) => r.year === y).length }))} />
        </div>
        <div className="card chart">
          <h3>By department</h3>
          <HBars tone="alt" rows={depts.map((d) => ({ k: d.short, v: regs.filter((r) => r.dept === d.code).length })).filter((r) => r.v || data.role !== 'super')} />
        </div>
        <div className="card chart">
          <h3>Registrations per day <span className="faint" style={{ fontSize: '.8rem', fontFamily: 'var(--sans)' }}>· last 14 days</span></h3>
          <Columns rows={byDay} />
        </div>
        <div className="card chart">
          <h3>Credit distribution <span className="faint" style={{ fontSize: '.8rem', fontFamily: 'var(--sans)' }}>· students by total credits</span></h3>
          {credits.length ? <Columns rows={credits} teal /> : <p className="faint">No registrations yet.</p>}
        </div>
      </div>
      <div className="card chart" style={{ marginTop: 14 }}>
        <h3>Year × department</h3>
        <div className="scroll-x">
          <table className="tbl matrix">
            <thead><tr><th>Year</th>{depts.map((d) => <th key={d.code} className="num">{d.short}</th>)}<th className="num">Total</th></tr></thead>
            <tbody>
              {YEARS.map((y) => {
                const row = depts.map((d) => {
                  const n = regs.filter((r) => r.year === y && r.dept === d.code).length;
                  const ros = data.roster.filter((r) => r.year === y && r.dept === d.code).length;
                  const has = subjectsFor(data.curriculum, y, d.code).length > 0;
                  return { d, n, ros, has };
                });
                const max = Math.max(1, ...regs.map(() => 0), ...row.map((x) => x.n));
                return (
                  <tr key={y}>
                    <td><b>{y}</b></td>
                    {row.map(({ d, n, ros, has }) => (
                      <td key={d.code} className="num cell" style={{ background: has ? `rgba(21,82,75,${0.06 + (n / max) * 0.3})` : 'transparent' }}>
                        {has ? n : <span className="faint">—</span>}{ros ? <small className="faint"> / {ros}</small> : null}
                      </td>
                    ))}
                    <td className="num"><b>{row.reduce((a, x) => a + x.n, 0)}</b></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="faint" style={{ fontSize: '.84rem', marginTop: 8 }}>Cells show registered students{data.roster.length ? ' / students on the roster' : ''}. “—” means no subjects are published for that combination.</p>
      </div>
    </>
  );
}

// ------------------------------------------------------------------ registrations
function RegsTab({ data, reload }: { data: AdminData; reload: () => void }) {
  const { session, handleError } = useApp();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [year, setYear] = useState('');
  const [dept, setDept] = useState('');
  const [status, setStatus] = useState('Registered');
  const [page, setPage] = useState(0);
  const [sel, setSel] = useState<string[]>([]);
  const [open, setOpen] = useState<RegistrationRecord | null>(null);
  const [view, setView] = useState<RegistrationRecord | null>(null);
  const [zipping, setZipping] = useState(false);
  const isSuper = data.role === 'super';
  const per = 25;
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return data.regs
      .filter((r) => (!year || r.year === year) && (!dept || r.dept === dept) && (!status || r.status === status))
      .filter((r) => !t || [r.regId, r.studentId, r.name, r.email, r.mobile].some((x) => String(x).toLowerCase().includes(t)))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [data.regs, q, year, dept, status]);
  useEffect(() => setPage(0), [q, year, dept, status]);
  const rows = list.slice(page * per, page * per + per);
  const depts = DEPARTMENTS.filter((d) => isSuper || data.depts.includes(d.code));

  async function pdf(r: RegistrationRecord) {
    if (!session) return;
    try {
      const res = await api.adminPdf(session, r.regId);
      if (res.pdfBase64) downloadBase64(res.pdfBase64, res.fileName, 'application/pdf');
      else setView(r);
    } catch (e) { handleError(e); }
  }
  async function zip() {
    if (!session || !sel.length) return;
    setZipping(true);
    try {
      const r = await api.adminZip(session, sel.slice(0, 150));
      downloadBase64(r.zipBase64, r.fileName, 'application/zip');
    } catch (e) { e instanceof ApiError && e.code === 'PREVIEW' ? toast(e.message, 'info') : handleError(e); } finally { setZipping(false); }
  }
  const allOnPage = rows.length > 0 && rows.every((r) => sel.includes(r.regId));
  return (
    <>
      <div className="toolbar">
        <label className="search" style={{ position: 'relative' }}>
          <span className="sr-only">Search</span>
          <input className="input" placeholder="Search name, ID, reg. no, mobile…" value={q} onChange={(e) => setQ(e.target.value)} style={{ paddingLeft: 40 }} />
          <span style={{ position: 'absolute', left: 14, top: 12, color: 'var(--ink-3)' }}><Icon name="search" /></span>
        </label>
        <select className="input" value={year} onChange={(e) => setYear(e.target.value)} aria-label="Year"><option value="">All years</option>{YEARS.map((y) => <option key={y}>{y}</option>)}</select>
        {depts.length > 1 && <select className="input" value={dept} onChange={(e) => setDept(e.target.value)} aria-label="Department"><option value="">All branches</option>{depts.map((d) => <option key={d.code} value={d.code}>{d.short}</option>)}</select>}
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status"><option value="">Any status</option><option>Registered</option><option>Re-opened</option></select>
        {sel.length > 0 && <button className="btn sm ghost" onClick={zip} disabled={zipping}>{zipping ? <Spinner /> : <Icon name="zip" />} {sel.length} PDFs (.zip)</button>}
      </div>
      <div className="card table-card">
        <div className="scroll-x">
          <table className="tbl">
            <thead>
              <tr>
                <th style={{ width: 36 }}><input type="checkbox" className="cb" aria-label="Select page" checked={allOnPage} onChange={() => setSel(allOnPage ? sel.filter((x) => !rows.some((r) => r.regId === x)) : [...new Set([...sel, ...rows.map((r) => r.regId)])])} /></th>
                <th>Student</th><th>Branch · Year</th><th className="num">Credits</th><th className="hide-sm">Registered</th><th className="hide-sm">E-mail</th><th className="num">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.regId}>
                  <td><input type="checkbox" className="cb" aria-label={`Select ${r.studentId}`} checked={sel.includes(r.regId)} onChange={() => setSel((s) => (s.includes(r.regId) ? s.filter((x) => x !== r.regId) : [...s, r.regId]))} /></td>
                  <td>
                    <b>{r.name}</b>
                    <div className="faint" style={{ fontSize: '.82rem' }}><span className="mono">{r.studentId}</span> · {r.mobile}{r.status !== 'Registered' && <> · <span className="pill warn" style={{ padding: '0 7px' }}>{r.status}</span></>}</div>
                  </td>
                  <td>{short(r.dept)} · {r.year}<div className="faint mono" style={{ fontSize: '.74rem' }}>{r.regId}</div></td>
                  <td className="num"><b>{r.totalCredits}</b><div className="faint" style={{ fontSize: '.78rem' }}>{r.subjects.length} subj</div></td>
                  <td className="hide-sm" style={{ whiteSpace: 'nowrap' }}>{fmtIst(r.createdAt)}</td>
                  <td className="hide-sm">{/^Sent/.test(r.emailStatus || '') ? <span className="pill ok">Sent</span> : <span className="pill warn" title={r.emailStatus}>{(r.emailStatus || 'Pending').split(' ')[0]}</span>}</td>
                  <td>
                    <div className="rowact">
                      <button className="iconbtn" title="View form" aria-label={`View form of ${r.studentId}`} onClick={() => setView(r)}><Icon name="eye" /></button>
                      <button className="iconbtn" title="Download PDF" aria-label={`Download PDF of ${r.studentId}`} onClick={() => pdf(r)}><Icon name="download" /></button>
                      <button className="iconbtn" title={isSuper ? 'Edit' : 'Details'} aria-label={`${isSuper ? 'Edit' : 'Details of'} ${r.studentId}`} onClick={() => setOpen(r)}><Icon name={isSuper ? 'edit' : 'file'} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={7} className="faint" style={{ textAlign: 'center', padding: 36 }}>No registrations match these filters.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="pager">
          <span>{list.length ? `${page * per + 1}-${Math.min(list.length, page * per + per)} of ${list.length}` : '0 results'}{sel.length ? ` · ${sel.length} selected` : ''}</span>
          <span style={{ display: 'flex', gap: 6 }}>
            <button className="btn xs ghost" disabled={page === 0} onClick={() => setPage((p) => p - 1)}><Icon name="arrowL" size={14} /> Prev</button>
            <button className="btn xs ghost" disabled={(page + 1) * per >= list.length} onClick={() => setPage((p) => p + 1)}>Next <Icon name="arrowR" size={14} /></button>
          </span>
        </div>
      </div>
      {open && <RecordDrawer reg={open} data={data} onClose={() => setOpen(null)} onChanged={() => { setOpen(null); reload(); }} />}
      {view && <FormPreview reg={view} onClose={() => setView(null)} onDownload={PREVIEW ? undefined : () => pdf(view)} />}
    </>
  );
}

function RecordDrawer({ reg, data, onClose, onChanged }: { reg: RegistrationRecord; data: AdminData; onClose: () => void; onChanged: () => void }) {
  const { session, handleError, config } = useApp();
  const toast = useToast();
  const isSuper = data.role === 'super';
  const crossYear = !!config.features?.crossYearSubjects;
  const [name, setName] = useState(reg.name);
  const [mobile, setMobile] = useState(reg.mobile);
  const [dept, setDept] = useState(reg.dept);
  const yearGroups = crossYear
    ? subjectsByYearForDept(data.curriculum, dept)
    : [{ year: (reg.year as YearCode), subjects: subjectsFor(data.curriculum, reg.year, dept) }];
  const subs = yearGroups.flatMap((g) => g.subjects);
  const [picked, setPicked] = useState<string[]>(() => {
    const pool = crossYear ? allSubjectsForDept(data.curriculum, reg.dept) : subjectsFor(data.curriculum, reg.year, reg.dept);
    return pool.filter((s) => reg.subjects.some((x) => x.code === s.code && x.name === s.name)).map((s) => s.id);
  });
  const [resend, setResend] = useState(false);
  const [busy, setBusy] = useState('');
  const [confirm, setConfirm] = useState<'' | 'delete' | 'reopen'>('');
  const [reason, setReason] = useState('');
  const total = sumCredits(subs.filter((s) => picked.includes(s.id)));

  async function save() {
    if (!session) return;
    setBusy('save');
    try {
      await api.adminUpdate(session, reg.regId, { name, mobile, dept, subjectIds: picked }, resend);
      toast(`Saved ${reg.studentId}. PDF regenerated${resend ? ' and e-mailed' : ''}.`, 'ok');
      onChanged();
    } catch (e) { handleError(e); } finally { setBusy(''); }
  }
  async function act() {
    if (!session || !confirm) return;
    setBusy(confirm);
    try {
      if (confirm === 'delete') await api.adminDelete(session, reg.regId, reason);
      else await api.adminReopen(session, reg.regId, reason);
      toast(confirm === 'delete' ? `Deleted ${reg.regId}` : `Re-opened - ${reg.studentId} can register again`, 'ok');
      onChanged();
    } catch (e) { handleError(e); } finally { setBusy(''); }
  }
  async function mail() {
    if (!session) return;
    setBusy('mail');
    try { const r = await api.adminResend(session, reg.regId); toast(r.emailStatus, 'ok'); } catch (e) { handleError(e); } finally { setBusy(''); }
  }

  return (
    <Drawer title={isSuper ? 'Edit registration' : 'Registration details'} onClose={onClose}>
      <p className="faint mono" style={{ marginTop: -8, marginBottom: 14, fontSize: '.84rem' }}>{reg.regId} · {reg.email}</p>
      {!isSuper ? (
        <>
          <dl className="review">
            <div><dt>Name</dt><dd>{reg.name}</dd></div>
            <div><dt>Mobile</dt><dd>{reg.mobile}</dd></div>
            <div><dt>Branch · Year</dt><dd>{short(reg.dept)} · {reg.year}</dd></div>
            <div><dt>Registered</dt><dd>{fmtIst(reg.createdAt)}</dd></div>
          </dl>
          <table className="tbl"><thead><tr><th>Year</th><th>Code</th><th>Subject</th><th className="num">Credits</th></tr></thead><tbody>{reg.subjects.map((s, i) => <tr key={i}><td>{subjectYearOf(s, reg.year, data.curriculum, reg.dept)}</td><td className="mono">{s.code}</td><td>{s.name}</td><td className="num">{s.credits}</td></tr>)}</tbody><tfoot><tr><td colSpan={3}>Total</td><td className="num">{reg.totalCredits}</td></tr></tfoot></table>
          <p className="faint" style={{ marginTop: 14, fontSize: '.88rem' }}>Corrections are made by the Dean office.</p>
        </>
      ) : (
        <>
          <div className="field"><label htmlFor="ename">Name (as per 10th memo)</label><input id="ename" className="input upper" value={name} onChange={(e) => setName(e.target.value.toUpperCase())} /></div>
          <div className="grid-2">
            <div className="field"><label htmlFor="emob">Mobile</label><input id="emob" className="input" value={mobile} inputMode="numeric" onChange={(e) => setMobile(e.target.value)} /></div>
            <div className="field"><label htmlFor="edept">Department</label>
              <select id="edept" className="input" value={dept} onChange={(e) => { setDept(e.target.value); setPicked(crossYear ? [] : subjectsFor(data.curriculum, reg.year, e.target.value).map((s) => s.id)); }}>
                {(crossYear ? DEPARTMENTS.filter((d) => departmentsOffering(data.curriculum).includes(d.code)) : DEPARTMENTS.filter((d) => subjectsFor(data.curriculum, reg.year, d.code).length)).map((d) => <option key={d.code} value={d.code}>{d.short}</option>)}
              </select>
            </div>
          </div>
          <div className="field">
            <label>Subjects · <span className="faint">{total} credits</span></label>
            {yearGroups.map((g) => (
              <div key={g.year} style={{ marginBottom: 10 }}>
                {crossYear && <div className="faint" style={{ fontSize: '.78rem', letterSpacing: '.08em', textTransform: 'uppercase', fontWeight: 700, margin: '8px 0 4px' }}>{g.year}</div>}
                {g.subjects.map((s) => (
                  <label key={s.id} className="chkrow">
                    <input type="checkbox" className="cb" checked={picked.includes(s.id)} onChange={() => setPicked((p) => (p.includes(s.id) ? p.filter((x) => x !== s.id) : [...p, s.id]))} />
                    <span><span className="mono faint" style={{ fontSize: '.8rem' }}>{s.code}</span> {s.name} <span className="faint">· {s.credits}</span></span>
                  </label>
                ))}
              </div>
            ))}
          </div>
          <label className="switch" style={{ marginBottom: 16 }}><input type="checkbox" checked={resend} onChange={(e) => setResend(e.target.checked)} /> E-mail the corrected PDF to the student</label>
          <div className="actions">
            <button className="btn" onClick={save} disabled={!!busy}>{busy === 'save' ? <Spinner /> : <Icon name="check" />} Save &amp; regenerate PDF</button>
            <button className="btn quiet sm" onClick={mail} disabled={!!busy}>{busy === 'mail' ? <Spinner /> : <Icon name="mail" />} Re-send e-mail</button>
          </div>
          <hr style={{ border: 0, borderTop: '1px solid var(--line)', margin: '22px 0' }} />
          <h4 style={{ fontFamily: 'var(--sans)', fontSize: '.8rem', letterSpacing: '.12em', textTransform: 'uppercase', color: 'var(--ink-3)', marginBottom: 10 }}>Careful</h4>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {reg.status === 'Registered' && <button className="btn ghost sm" onClick={() => setConfirm('reopen')}><Icon name="unlock" /> Re-open for student</button>}
            <button className="btn danger sm" onClick={() => setConfirm('delete')}><Icon name="trash" /> Delete record</button>
          </div>
        </>
      )}
      {confirm && (
        <Modal title={confirm === 'delete' ? 'Delete this registration?' : 'Re-open this registration?'} onClose={() => setConfirm('')}>
          <p className="muted" style={{ marginBottom: 12 }}>
            {confirm === 'delete'
              ? `The row for ${reg.studentId} is removed from the sheet and its PDF is moved to Drive trash. A full snapshot is kept in the audit log.`
              : `${reg.studentId}'s current form is marked “Re-opened” and the student can submit a fresh registration.`}
          </p>
          <div className="field"><label htmlFor="why">Reason (kept in the audit log)</label><textarea id="why" className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Student changed branch after counselling" /></div>
          <div className="actions">
            <button className="btn quiet" onClick={() => setConfirm('')}>Cancel</button>
            <button className={`btn ${confirm === 'delete' ? 'danger' : 'terra'}`} onClick={act} disabled={!reason.trim() || !!busy}>{busy ? <Spinner /> : null} {confirm === 'delete' ? 'Delete' : 'Re-open'}</button>
          </div>
        </Modal>
      )}
    </Drawer>
  );
}

// ------------------------------------------------------------------ roster
function RosterTab({ data, reload }: { data: AdminData; reload: () => void }) {
  const { session, handleError } = useApp();
  const toast = useToast();
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const pend = pendingRows(data);
  const [q, setQ] = useState('');
  const shown = pend.filter((r) => !q || Object.values(r).some((v) => String(v).toLowerCase().includes(q.toLowerCase()))).slice(0, 200);

  async function upload(f: File) {
    if (!session) return;
    setBusy(true);
    try {
      const raw = await readSheet(f);
      const pick = (o: Record<string, unknown>, keys: string[]) => {
        const k = Object.keys(o).find((x) => keys.includes(x.trim().toLowerCase().replace(/[^a-z]/g, '')));
        return k ? String(o[k]).trim() : '';
      };
      const rows: RosterRow[] = raw.map((o) => {
        let id = pick(o, ['studentid', 'id', 'idno', 'rollno', 'email']).toUpperCase();
        id = id.split('@')[0];
        let dept = pick(o, ['department', 'dept', 'branch']).toUpperCase().replace('MECHANICAL', 'MECH').replace(/^ME$/, 'MECH').replace(/^CE$/, 'CIVIL').replace(/^AI ?& ?ML$|^CSE ?\(AI.*$/, 'AIML');
        if (!DEPARTMENTS.some((d) => d.code === dept)) dept = DEPARTMENTS.find((d) => d.short.toUpperCase() === dept)?.code || dept;
        let year = pick(o, ['year', 'class']).toUpperCase().replace(/^([234])$/, 'E$1');
        if (!year && /^[OSNR]\d{2}/.test(id)) year = `E${(ACADEMIC.startYear % 100) - Number(id.slice(1, 3)) - 1}`;
        return { studentId: id, name: pick(o, ['name', 'studentname']).toUpperCase(), dept, year };
      }).filter((r) => /^[OSNR]\d{2}\d+$/.test(r.studentId));
      if (!rows.length) throw new Error('No student IDs found. Use columns: Student ID, Name, Year, Department.');
      const res = await api.adminRoster(session, rows);
      toast(`Roster saved: ${res.count} students`, 'ok');
      reload();
    } catch (e) { handleError(e); } finally { setBusy(false); }
  }
  return (
    <div className="two-col" style={{ alignItems: 'start' }}>
      <div className="card pad">
        <h3>Roster</h3>
        <p className="muted" style={{ margin: '6px 0 14px' }}>{data.roster.length ? `${data.roster.length} students on the roster · ${pend.length} yet to register.` : 'Upload the list of students expected to register to see who is still pending.'}</p>
        {data.role === 'super' ? (
          <label className={`dropzone ${over ? 'over' : ''}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) upload(f); }} style={{ display: 'block', cursor: 'pointer' }}>
            <input type="file" accept=".xlsx,.xls,.csv" className="sr-only" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
            {busy ? <Spinner /> : <Icon name="upload" size={26} />}
            <div style={{ fontWeight: 650, marginTop: 6 }}>Drop an Excel / CSV here or click to choose</div>
            <div className="faint" style={{ fontSize: '.86rem' }}>Columns: Student ID, Name, Year (E2/E3/E4), Department (CSE, AIML, ECE, EEE, CIVIL, MECH). Replaces the current roster.</div>
          </label>
        ) : (
          <p className="faint">The Dean office uploads the roster.</p>
        )}
        <div style={{ marginTop: 16 }}><HBars tone="sf" rows={summaryRows(data).filter((r) => r['On roster']).map((r) => ({ k: `${r.Year} ${r.Department}`, v: Number(r.Pending), sub: `/ ${r['On roster']}` }))} /></div>
      </div>
      <div className="card table-card">
        <div style={{ padding: '16px 16px 6px', display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <h3>Pending students</h3>
          {pend.length > 0 && <button className="btn xs ghost" onClick={() => downloadBlob(new Blob([toCsv(pend)], { type: 'text/csv' }), `pending-${ACADEMIC.termKey}.csv`)}><Icon name="download" size={14} /> CSV</button>}
        </div>
        {pend.length > 0 && <div style={{ padding: '0 16px 10px' }}><input className="input" style={{ minHeight: 40 }} placeholder="Filter…" value={q} onChange={(e) => setQ(e.target.value)} /></div>}
        <div className="scroll-x" style={{ maxHeight: 460 }}>
          <table className="tbl">
            <thead><tr><th>ID</th><th>Name</th><th>Branch · Year</th></tr></thead>
            <tbody>
              {shown.map((r) => <tr key={r['Student ID']}><td className="mono">{r['Student ID']}</td><td>{r.Name}</td><td>{r.Department} · {r.Year}</td></tr>)}
              {!shown.length && <tr><td colSpan={3} className="faint" style={{ textAlign: 'center', padding: 30 }}>{data.roster.length ? 'Everyone on the roster has registered 🎉' : 'No roster uploaded yet.'}</td></tr>}
            </tbody>
          </table>
        </div>
        {pend.length > 200 && <div className="pager">Showing 200 of {pend.length}. Download CSV for the full list.</div>}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ settings
const toLocal = (iso: string) => (iso ? new Date(new Date(iso).getTime() + 330 * 60000).toISOString().slice(0, 16) : '');
const fromLocal = (v: string) => (v ? new Date(v + ':00+05:30').toISOString() : '');
function SettingsTab({ data, reload }: { data: AdminData; reload: () => void }) {
  const { session, handleError } = useApp();
  const toast = useToast();
  const [s, setS] = useState<Settings>(data.settings);
  const [busy, setBusy] = useState(false);
  async function save() {
    if (!session) return;
    setBusy(true);
    try { await api.adminSettings(session, s); toast('Settings saved', 'ok'); reload(); } catch (e) { handleError(e); } finally { setBusy(false); }
  }
  return (
    <div className="two-col" style={{ alignItems: 'start' }}>
      <div className="card pad">
        <h3>Registration window</h3>
        <p className="muted" style={{ margin: '6px 0 18px' }}>Students can submit only while the switch is on and the current time (IST) is inside the window.</p>
        <label className="switch" style={{ marginBottom: 18 }}><input type="checkbox" checked={s.open} onChange={(e) => setS({ ...s, open: e.target.checked })} /> Accept registrations</label>
        <div className="grid-2">
          <div className="field"><label htmlFor="oa">Opens at (IST)</label><input id="oa" type="datetime-local" className="input" value={toLocal(s.opensAt)} onChange={(e) => setS({ ...s, opensAt: fromLocal(e.target.value) })} /><span className="hint">Leave empty to open immediately</span></div>
          <div className="field"><label htmlFor="ca">Closes at (IST)</label><input id="ca" type="datetime-local" className="input" value={toLocal(s.closesAt)} onChange={(e) => setS({ ...s, closesAt: fromLocal(e.target.value) })} /><span className="hint">Leave empty for no deadline</span></div>
        </div>
      </div>
      <div className="card pad">
        <h3>Announcement banner</h3>
        <p className="muted" style={{ margin: '6px 0 18px' }}>Shown at the top of every page for everyone.</p>
        <div className="field"><label htmlFor="an">Message</label><textarea id="an" className="input" maxLength={500} value={s.announcement} onChange={(e) => setS({ ...s, announcement: e.target.value })} placeholder="e.g. Last date to register: 12 Dec, 5 PM" /></div>
        <div className="field"><label htmlFor="tone">Style</label><select id="tone" className="input" value={s.tone} onChange={(e) => setS({ ...s, tone: e.target.value })}><option value="info">Calm (teal)</option><option value="warn">Important (saffron)</option><option value="success">Good news (green)</option></select></div>
        {s.announcement && <Banner tone={s.tone}>{s.announcement}</Banner>}
      </div>
      <div style={{ gridColumn: '1 / -1' }}><button className="btn" onClick={save} disabled={busy}>{busy ? <Spinner /> : <Icon name="check" />} Save settings</button></div>
    </div>
  );
}

// ------------------------------------------------------------------ audit
function AuditTab() {
  const { session, handleError } = useApp();
  const [entries, setEntries] = useState<AuditEntry[] | null>(null);
  useEffect(() => { if (session) api.adminAudit(session).then((r) => setEntries(r.entries), handleError); }, [session, handleError]);
  if (!entries) return <div className="skeleton" style={{ height: 200 }} />;
  return (
    <div className="card table-card">
      <div className="scroll-x">
        <table className="tbl">
          <thead><tr><th>When (IST)</th><th>Who</th><th>Action</th><th>Registration</th><th>Details</th></tr></thead>
          <tbody>
            {entries.map((e, i) => (
              <tr key={i}><td style={{ whiteSpace: 'nowrap' }}>{fmtIst(e.at)}</td><td>{e.actor}</td><td><span className="pill">{e.action}</span></td><td className="mono" style={{ fontSize: '.8rem' }}>{e.regId}</td><td className="faint" style={{ fontSize: '.82rem', maxWidth: 420, wordBreak: 'break-word' }}>{e.details}</td></tr>
            ))}
            {!entries.length && <tr><td colSpan={5} className="faint" style={{ textAlign: 'center', padding: 30 }}>No admin actions yet. Every edit, delete, re-open, roster upload and settings change is recorded here.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
