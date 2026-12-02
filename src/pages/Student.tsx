import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../App';
import {
  ACADEMIC,
  DECLARATION,
  HARD_COPY_NOTE,
  INSTRUCTIONS,
  MOBILE_RE,
  YEAR_LABEL,
  YEAR_ORDINAL,
  deptByCode,
  departmentsFor,
  departmentsOffering,
  groupSubjectsByYear,
  isYearScopedAutoTick,
  normalizeMobile,
  subjectIdsMatchingPrior,
  normalizeName,
  subjectsByYearForDept,
  subjectsFor,
  sumCredits,
  validateRegistration,
  type Subject,
  type YearCode,
} from '../shared/core';
import { api } from '../lib/api';
import { downloadBase64 } from '../lib/files';
import { PREVIEW } from '../lib/env';
import { go } from '../lib/router';
import { ApiError, type RegistrationRecord } from '../lib/types';
import { Icon, Spinner } from '../components/Icon';
import { Banner, FormPreview, Stamp, useToast } from '../components/ui';
import { Denied, Loading, NeedSignIn } from './Gates';
import { fmtDay } from './Landing';

export function StudentPage() {
  const { session, me, meLoading, route, backendOk } = useApp();
  if (!session) return <NeedSignIn />;
  if (!me || (meLoading && !me)) return <Loading />;
  // Wait for the live config (features flag) so we never flash the old year-scoped, pre-ticked list.
  if (!PREVIEW && backendOk === null) return <Loading />;
  if (me.role !== 'student') {
    if (me.role === 'rejected') return <Denied />;
    go('/admin');
    return null;
  }
  const id = me.identity!;
  if (me.registration) return <MyRegistration reg={me.registration} fresh={route.query.get('new') === '1'} />;
  return (
    <div className="wrap wrap-narrow">
      <div className="page-head">
        <IdentityCard />
      </div>
      {!id.eligible ? (
        <div className="card pad empty">
          <div className="art">🌱</div>
          <h2>Not part of this registration</h2>
          <p className="muted" style={{ margin: '10px auto 0', maxWidth: 480 }}>{id.reason}</p>
          <p className="faint" style={{ marginTop: 10 }}>If this looks wrong, please contact the Dean office (Academics).</p>
        </div>
      ) : !me.settings.isOpenNow ? (
        <div className="card pad empty">
          <div className="art">🕰️</div>
          <h2>Registration is closed right now</h2>
          <p className="muted" style={{ marginTop: 10 }}>
            {me.settings.opensAt && new Date(me.settings.opensAt) > new Date()
              ? `It opens on ${fmtDay(me.settings.opensAt)}.`
              : me.settings.closesAt
                ? `The window closed on ${fmtDay(me.settings.closesAt)}.`
                : 'The Dean office has paused registrations.'}{' '}
            Please contact the Dean office if you still need to register.
          </p>
        </div>
      ) : (
        <RegistrationFlow />
      )}
    </div>
  );
}

function IdentityCard() {
  const { me, session } = useApp();
  const id = me!.identity!;
  return (
    <div className="card raised idcard">
      <span className="avatar" aria-hidden="true">{(session?.name || id.id)[0]}</span>
      <div style={{ minWidth: 0, position: 'relative', zIndex: 1 }}>
        <div className="eyebrow" style={{ fontSize: '.7rem' }}>Signed in student</div>
        <h3 style={{ fontSize: '1.35rem', marginTop: 2 }}>{session?.name || id.id}</h3>
        <div className="meta">
          <span><b className="mono">{id.id}</b></span>
          <span>Batch {id.batchLabel}</span>
          {id.campus && <span>{id.campus === 'Ongole' ? 'Ongole campus' : `${id.campus} ID`}</span>}
        </div>
      </div>
      <div className="yearbadge" aria-label={`Detected year: ${id.yearLabel}`}>
        <div className="big">{id.yearCode || '—'}</div>
        <small>{id.yearCode ? `${YEAR_ORDINAL[id.yearCode as YearCode]} year · ${id.batchLabel}` : id.yearLabel}</small>
        {id.yearOverridden && <small>Set by the Dean office</small>}
      </div>
    </div>
  );
}

const STEPS = ['Branch & details', 'Subjects', 'Declaration', 'Review'];

function RegistrationFlow() {
  const { me, session, config, setMe, handleError } = useApp();
  const toast = useToast();
  const id = me!.identity!;
  const cur = config.curriculum;
  const crossYear = !!config.features?.crossYearSubjects;
  const depts = crossYear ? departmentsOffering(cur) : departmentsFor(cur, id.yearCode);
  const prior = me!.priorRegistration || null;
  const draftKey = `semreg-draft-${id.id}`;
  const draft = useMemo(() => {
    try { return JSON.parse(sessionStorage.getItem(draftKey) || '{}'); } catch { return {}; }
  }, [draftKey]);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<'fwd' | 'back'>('fwd');
  const [dept, setDept] = useState<string>(draft.dept || prior?.dept || '');
  const [name, setName] = useState<string>(draft.name || prior?.name || '');
  const [mobile, setMobile] = useState<string>(draft.mobile || prior?.mobile || '');
  const [picked, setPicked] = useState<string[]>(() => {
    const raw: string[] = Array.isArray(draft.picked) ? draft.picked : [];
    const fromPrior = prior ? subjectIdsMatchingPrior(prior.subjects, cur, prior.dept || '') : [];
    const own = subjectsFor(cur, id.yearCode, draft.dept || prior?.dept || '').map((s) => s.id);
    if (crossYear && raw.length && isYearScopedAutoTick(raw, own)) return fromPrior;
    if (raw.length) return raw;
    return fromPrior;
  });
  const [declared, setDeclared] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [serverErr, setServerErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState(0);
  const yearGroups = dept ? subjectsByYearForDept(cur, dept) : [];
  const subjects = crossYear ? yearGroups.flatMap((g) => g.subjects) : subjectsFor(cur, id.yearCode, dept);

  useEffect(() => {
    try { sessionStorage.setItem(draftKey, JSON.stringify({ dept, name, mobile, picked })); } catch { /* ignore */ }
  }, [draftKey, dept, name, mobile, picked]);

  // If config arrives (or is refreshed) after the old auto-tick ran, drop that pre-ticked own-year set.
  // Do not clear a genuine prefill from a re-opened registration, even if it happens to be the full own-year list.
  useEffect(() => {
    if (!crossYear || !dept) return;
    const own = subjectsFor(cur, id.yearCode, dept).map((s) => s.id);
    const fromPrior = prior && dept === prior.dept ? subjectIdsMatchingPrior(prior.subjects, cur, dept) : [];
    setPicked((p) => {
      if (!isYearScopedAutoTick(p, own)) return p;
      const same = p.length === fromPrior.length && fromPrior.every((id) => p.includes(id));
      return same ? p : [];
    });
  }, [crossYear, dept, cur, id.yearCode, prior]);

  const chooseDept = (d: string) => {
    setDept(d);
    // Old backend: tick the student's year list. New backend: start with nothing ticked.
    setPicked(crossYear
      ? (prior && d === prior.dept ? subjectIdsMatchingPrior(prior.subjects, cur, d) : [])
      : subjectsFor(cur, id.yearCode, d).map((s) => s.id));
  };
  const v = validateRegistration({ dept, name, mobile, subjectIds: picked, declaration: declared }, id, cur, { anyYearOfDept: crossYear });
  const err = { ...v.errors, ...serverErr };
  const chosen = (v.value?.subjects) || subjects.filter((s) => picked.includes(s.id));
  const total = sumCredits(chosen);
  const all = sumCredits(subjects);
  const stepValid = [!err.dept && !err.name && !err.mobile, !err.subjects, !err.declaration, v.ok];

  const next = () => {
    if (!stepValid[step]) {
      setTouched({ dept: true, name: true, mobile: true, subjects: true, declaration: step >= 2 });
      return;
    }
    setDir('fwd');
    setStep((s) => Math.min(3, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const back = () => {
    setDir('back');
    setStep((s) => Math.max(0, s - 1));
  };

  async function submit() {
    if (!v.ok || !session) return;
    setBusy(true);
    setPhase(0);
    const timers = [setTimeout(() => setPhase(1), 900), setTimeout(() => setPhase(2), 2200)];
    try {
      const res = await api.register(session, { dept, name, mobile, subjectIds: picked, declaration: true });
      setPhase(3);
      sessionStorage.removeItem(draftKey);
      if (res.pdfBase64) {
        try { sessionStorage.setItem('semreg-pdf-' + res.registration.regId, res.pdfBase64); } catch { /* too large: re-download from server */ }
      }
      setMe({ ...me!, registration: res.registration });
      go('/my?new=1');
    } catch (e) {
      if (e instanceof ApiError && e.fields) {
        setServerErr(e.fields);
        setTouched({ dept: true, name: true, mobile: true, subjects: true, declaration: true });
        setStep(e.fields.subjects ? 1 : e.fields.declaration ? 2 : 0);
      }
      if (e instanceof ApiError && e.code === 'DUPLICATE') {
        toast(e.message, 'bad');
        const m = await api.me(session).catch(() => null);
        if (m) setMe(m);
      } else handleError(e);
    } finally {
      timers.forEach(clearTimeout);
      setBusy(false);
    }
  }

  if (busy) {
    const items = ['Recording your registration', 'Preparing your verified form', PREVIEW ? 'Finishing up (preview: no e-mail)' : `E-mailing the PDF to ${session?.email}`];
    return (
      <div className="card raised success" aria-live="polite">
        <div className="burst" />
        <Stamp big />
        <h2>Submitting your registration…</h2>
        <div className="loading-steps">
          {items.map((t, i) => (
            <div key={t} className={phase > i ? 'done' : phase === i ? 'on' : ''}>
              {phase > i ? <Icon name="check" /> : phase === i ? <Spinner /> : <Icon name="info" />} {t}
            </div>
          ))}
        </div>
        <p className="faint" style={{ marginTop: 16, fontSize: '.9rem' }}>Please keep this tab open. This usually takes 5-15 seconds.</p>
      </div>
    );
  }

  return (
    <>
      <ol className="stepper" aria-label="Registration steps">
        {STEPS.map((s, i) => (
          <li key={s} className={i < step ? 'done' : i === step ? 'now' : ''} aria-current={i === step ? 'step' : undefined}>
            <span className="bub">{i < step ? <Icon name="check" size={15} stroke={3} /> : i + 1}</span>
            <span className="lbl">{s}</span>
          </li>
        ))}
      </ol>

      <div className={`card raised panel panel-enter ${dir === 'back' ? 'back' : ''}`} key={step}>
        {step === 0 && (
          <>
            <h2>Branch &amp; your details</h2>
            <p className="sub">{crossYear ? 'Choose your department and fill in two details. On the next step you will see every subject of that department, year by year, and tick only those you are registering for.' : 'Your year was detected from your ID. Choose your department and fill in two details.'}</p>
            <div className="field">
              <label htmlFor="dept">Department</label>
              <select id="dept" className="input" value={dept} onChange={(e) => chooseDept(e.target.value)} onBlur={() => setTouched((t) => ({ ...t, dept: true }))} aria-invalid={!!(touched.dept && err.dept)}>
                <option value="">Select your department…</option>
                {depts.map((d) => (
                  <option key={d} value={d}>{deptByCode(d)!.short} - {deptByCode(d)!.name}</option>
                ))}
              </select>
              {touched.dept && err.dept && <span className="err">{err.dept}</span>}
              {dept && <span className="hint">{crossYear ? `${subjects.length} subjects · ${all} credits published for ${deptByCode(dept)!.short} (E2–E4)` : `${subjects.length} subjects · ${all} credits published for ${id.yearCode} ${deptByCode(dept)!.short}`}</span>}
            </div>
            <div className="field">
              <label htmlFor="name">Full name as per 10th class marks memo</label>
              <input id="name" className="input upper" autoComplete="name" value={name} maxLength={80} placeholder="e.g. POTHUMAHANTY HARSHA VARDHAN"
                onChange={(e) => { setName(e.target.value.toUpperCase()); setServerErr((x) => ({ ...x, name: '' })); }}
                onBlur={() => { setName(normalizeName(name)); setTouched((t) => ({ ...t, name: true })); }} aria-invalid={!!(touched.name && err.name)} aria-describedby="name-hint" />
              <span className="hint" id="name-hint">Use capital letters exactly as printed on your SSC / 10th marks memo - surname first if that is how it appears.</span>
              {touched.name && err.name && <span className="err">{err.name}</span>}
            </div>
            <div className="field">
              <label htmlFor="mobile">Mobile number</label>
              <div className="prefix">
                <span>+91</span>
                <input id="mobile" className="input" inputMode="numeric" autoComplete="tel-national" value={mobile} placeholder="98XXXXXXXX" maxLength={14}
                  onChange={(e) => setMobile(e.target.value.replace(/[^\d+ ]/g, ''))} onBlur={() => { setMobile(normalizeMobile(mobile)); setTouched((t) => ({ ...t, mobile: true })); }}
                  aria-invalid={!!(touched.mobile && err.mobile)} />
              </div>
              {touched.mobile && err.mobile ? <span className="err">{err.mobile}</span> : MOBILE_RE.test(normalizeMobile(mobile)) && <span className="hint" style={{ color: 'var(--ok)' }}>✓ Looks good</span>}
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div className="subj-head">
              <div>
                <h2>Your subjects</h2>
                <p className="sub" style={{ margin: 0 }}>{crossYear
                  ? (prior
                    ? `${deptByCode(dept)?.short} · ${ACADEMIC.semesterLabel}. Your earlier form was re-opened so you can update your subjects. Previous choices are ticked where they still appear on the list.`
                    : `${deptByCode(dept)?.short} · ${ACADEMIC.semesterLabel}. Tick every subject you are registering for, from any year. Nothing is pre-selected.`)
                  : `${deptByCode(dept)?.short} · ${id.yearLabel} · ${ACADEMIC.semesterLabel}. Tick every subject you are registering for.`}</p>
              </div>
              <div className="credit-meter" aria-live="polite">
                <div className="ring" style={{ ['--p' as string]: crossYear ? (chosen.length ? 100 : 0) : (all ? (total / all) * 100 : 0) }}><b>{total}</b></div>
                <div style={{ lineHeight: 1.25 }}>
                  <b>{total} credits</b>
                  <div className="faint" style={{ fontSize: '.86rem' }}>{crossYear ? `${chosen.length} subject${chosen.length === 1 ? '' : 's'} selected` : `${chosen.length} of ${subjects.length} subjects`}</div>
                </div>
              </div>
            </div>
            {subjects.length === 0 ? (
              <div className="empty"><div className="art">📜</div><h3>Subjects not yet published</h3><p className="muted">The subject list for this year and department has not been published yet. Please check back soon.</p></div>
            ) : (
              <>
                {!crossYear && (
                  <button className="toggle-all" onClick={() => setPicked(chosen.length === subjects.length ? [] : subjects.map((s) => s.id))}>
                    <Icon name="check" size={15} /> {chosen.length === subjects.length ? 'Clear all' : 'Select all subjects'}
                  </button>
                )}
                {crossYear ? (
                  <YearSubjectPicker
                    groups={yearGroups}
                    studentYear={id.yearCode}
                    picked={picked}
                    onToggle={(sid) => setPicked((p) => (p.includes(sid) ? p.filter((x) => x !== sid) : [...p, sid]))}
                    onToggleYear={(ids, on) => setPicked((p) => on ? Array.from(new Set([...p, ...ids])) : p.filter((x) => !ids.includes(x)))}
                  />
                ) : (
                  <SubjectGroups subjects={subjects} picked={picked} onToggle={(sid) => setPicked((p) => (p.includes(sid) ? p.filter((x) => x !== sid) : [...p, sid]))} />
                )}
                {touched.subjects && err.subjects && <span className="err" style={{ color: 'var(--danger)', fontWeight: 600 }}>{err.subjects}</span>}
                {!crossYear && chosen.length > 0 && chosen.length < subjects.length && (
                  <Banner tone="warn" className="">You have left out {subjects.length - chosen.length} subject{subjects.length - chosen.length > 1 ? 's' : ''}. You are permitted to attend and write exams only for the subjects you register.</Banner>
                )}
              </>
            )}
          </>
        )}

        {step === 2 && (
          <div className="instructions">
            <h2>General instructions</h2>
            <p className="sub">Please read these carefully. They are printed on your registration form.</p>
            <ol>{INSTRUCTIONS.map((t) => <li key={t}>{t}</li>)}</ol>
            <div className="note"><b>Note:</b> {HARD_COPY_NOTE}</div>
            <label className={`declare ${declared ? 'on' : ''}`}>
              <input type="checkbox" className="sr-only" checked={declared} onChange={(e) => setDeclared(e.target.checked)} />
              <span className="dbox" aria-hidden="true"><Icon name="check" size={15} stroke={3} /></span>
              <span>
                <b>Declaration</b>
                <div className="muted" style={{ marginTop: 2 }}>{DECLARATION}</div>
              </span>
            </label>
            {touched.declaration && err.declaration && <div className="field" style={{ marginTop: 8 }}><span className="err">{err.declaration}</span></div>}
          </div>
        )}

        {step === 3 && (
          <>
            <h2>Review &amp; confirm</h2>
            <p className="sub">Check everything once. After you submit, only the Dean office can make changes.</p>
            <dl className="review">
              <div><dt>Name</dt><dd>{normalizeName(name)}</dd></div>
              <div><dt>ID · Email</dt><dd><span className="mono">{id.id}</span> · {session?.email}</dd></div>
              <div><dt>Branch · Year</dt><dd>{deptByCode(dept)?.short} · {id.yearLabel}</dd></div>
              <div><dt>Mobile</dt><dd>+91 {normalizeMobile(mobile)}</dd></div>
            </dl>
            <SubjectsTable subjects={chosen} fallbackYear={id.yearCode || ''} total={total} />
            <Banner tone="success" className=""><b>Declaration accepted.</b> Your form will be generated with the Dean office verification block and e-mailed to <b>{session?.email}</b>.</Banner>
          </>
        )}

        <div className="actions" style={{ marginTop: 24 }}>
          {step > 0 ? <button className="btn quiet" onClick={back}><Icon name="arrowL" /> Back</button> : <span />}
          {step < 3 ? (
            <button className="btn" onClick={next} aria-disabled={!stepValid[step]}>Continue <Icon name="arrowR" /></button>
          ) : (
            <button className="btn terra" onClick={submit} disabled={!v.ok}><Icon name="check" /> Submit &amp; Register</button>
          )}
        </div>
      </div>
    </>
  );
}

function SubjectGroups({ subjects, picked, onToggle }: { subjects: Subject[]; picked: string[]; onToggle: (id: string) => void }) {
  const groups: [string, Subject[]][] = [
    ['Theory & electives', subjects.filter((s) => s.type === 'theory')],
    ['Laboratories', subjects.filter((s) => s.type === 'lab')],
    ['Projects & community service', subjects.filter((s) => s.type === 'project')],
  ];
  let i = 0;
  return (
    <>
      {groups.filter(([, l]) => l.length).map(([title, list]) => (
        <div className="subj-group" key={title}>
          <h4>{title}</h4>
          {list.map((s) => {
            const on = picked.includes(s.id);
            return (
              <label key={s.id} className={`subj ${on ? 'on' : ''}`} style={{ ['--i' as string]: i++ }}>
                <input type="checkbox" checked={on} onChange={() => onToggle(s.id)} aria-label={`${s.code} ${s.name}, ${s.credits} credits`} />
                <span className="box"><Icon name="check" size={15} stroke={3} className="" /></span>
                <span style={{ minWidth: 0 }}>
                  <div className="nm">{s.name}</div>
                  <div className="cd">
                    <span className="mono">{s.code}</span>
                    {s.type !== 'theory' && <span className={`tag ${s.type}`}>{s.type}</span>}
                    {s.nptel && <span className="tag nptel">NPTEL</span>}
                    {s.elective && <span className="tag elective">Elective</span>}
                    {s.credits === 0 && <span className="tag zero">Non-credit</span>}
                    {s.offeredBy && <span className="hide-sm">· {s.offeredBy}</span>}
                  </div>
                </span>
                <span className="cr">{s.credits}<small>credits</small></span>
              </label>
            );
          })}
        </div>
      ))}
    </>
  );
}


function YearSubjectPicker({
  groups, studentYear, picked, onToggle, onToggleYear,
}: {
  groups: { year: YearCode; subjects: Subject[] }[];
  studentYear: string | null;
  picked: string[];
  onToggle: (id: string) => void;
  onToggleYear: (ids: string[], on: boolean) => void;
}) {
  const [open, setOpen] = useState<Record<string, boolean>>(() => Object.fromEntries(groups.map((g) => [g.year, true])));
  return (
    <div className="year-blocks">
      {groups.map((g) => {
        const ids = g.subjects.map((s) => s.id);
        const n = ids.filter((id) => picked.includes(id)).length;
        const credits = sumCredits(g.subjects.filter((s) => picked.includes(s.id)));
        const isOpen = !!open[g.year];
        const allOn = n === ids.length && ids.length > 0;
        return (
          <section key={g.year} className={`year-block ${isOpen ? 'open' : ''} ${n ? 'has-picked' : ''}`}>
            <div className="year-block-head">
              <button type="button" className="year-toggle" aria-expanded={isOpen} onClick={() => setOpen((o) => ({ ...o, [g.year]: !o[g.year] }))}>
                <Icon name="chevron" size={16} className="year-chevron" />
                <span className="year-title">{g.year} · {YEAR_LABEL[g.year]}</span>
                {g.year === studentYear && <span className="tag year-yours">Your year</span>}
                <span className="year-meta faint">{g.subjects.length} subjects{n ? ` · ${n} ticked · ${credits} cr` : ''}</span>
              </button>
              <button type="button" className="toggle-all year-select" onClick={() => onToggleYear(ids, !allOn)}>
                {allOn ? 'Clear' : 'Tick all'} {g.year}
              </button>
            </div>
            {isOpen && <SubjectGroups subjects={g.subjects} picked={picked} onToggle={onToggle} />}
          </section>
        );
      })}
    </div>
  );
}

function SubjectsTable({
  subjects, fallbackYear, total,
}: {
  subjects: Array<{ id?: string; code: string; name: string; credits: number; year?: string }>;
  fallbackYear: string;
  total: number;
}) {
  const groups = groupSubjectsByYear(subjects, fallbackYear);
  let n = 0;
  return (
    <div className="scroll-x">
      <table className="tbl">
        <thead><tr><th>#</th><th>Year</th><th>Code</th><th>Subject</th><th className="num">Credits</th></tr></thead>
        <tbody>
          {groups.map((g) => g.subjects.map((s) => {
            n += 1;
            return (
              <tr key={s.id || `${g.year}-${s.code}-${n}`}>
                <td>{n}</td>
                <td>{g.year}</td>
                <td className="mono">{s.code}</td>
                <td>{s.name}</td>
                <td className="num">{s.credits}</td>
              </tr>
            );
          }))}
        </tbody>
        <tfoot><tr><td colSpan={4}>Total credits</td><td className="num">{total}</td></tr></tfoot>
      </table>
    </div>
  );
}

function MyRegistration({ reg, fresh }: { reg: RegistrationRecord; fresh: boolean }) {
  const { session, handleError } = useApp();
  const toast = useToast();
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState('');
  const dept = deptByCode(reg.dept);

  async function download() {
    if (!session) return;
    const cached = sessionStorage.getItem('semreg-pdf-' + reg.regId);
    if (cached) return downloadBase64(cached, `${reg.regId}.pdf`, 'application/pdf');
    setBusy('pdf');
    try {
      const r = await api.myPdf(session);
      if (r.pdfBase64) downloadBase64(r.pdfBase64, r.fileName, 'application/pdf');
      else setPreview(true);
    } catch (e) { handleError(e); } finally { setBusy(''); }
  }
  async function resend() {
    if (!session) return;
    setBusy('mail');
    try {
      const r = await api.resendMine(session);
      toast(/^Sent/.test(r.emailStatus) ? `Sent again to ${session.email}` : r.emailStatus, /^Sent/.test(r.emailStatus) ? 'ok' : 'info');
    } catch (e) { handleError(e); } finally { setBusy(''); }
  }

  return (
    <div className="wrap wrap-narrow" style={{ paddingTop: 30 }}>
      <div className="card raised success">
        <div className="burst" />
        <Stamp big press={fresh} sub={`${dept?.short || reg.dept} · ${reg.year} · ${ACADEMIC.semesterLabel}`} />
        <h2>{fresh ? 'You’re registered!' : 'Your registration is confirmed'}</h2>
        <p className="muted" style={{ marginTop: 8 }}>
          {reg.name} · <span className="mono">{reg.studentId}</span> · {dept?.short} {reg.year} · <b>{reg.totalCredits} credits</b>
        </p>
        <div className="regno"><Icon name="file" size={16} /> {reg.regId}</div>
        <p className="faint" style={{ marginTop: 10, fontSize: '.92rem' }}>
          Registered {fmtDay(reg.createdAt)} IST ·{' '}
          {PREVIEW ? 'Preview: no e-mail is sent' : /^Sent/.test(reg.emailStatus || '') ? `PDF e-mailed to ${reg.email}` : `E-mail: ${reg.emailStatus || 'being sent'} (${reg.email})`}
        </p>
        <div className="row">
          <button className="btn" onClick={download} disabled={busy === 'pdf'}>{busy === 'pdf' ? <Spinner /> : <Icon name="download" />} Download PDF</button>
          <button className="btn ghost" onClick={() => setPreview(true)}><Icon name="eye" /> View / print form</button>
          <button className="btn quiet" onClick={resend} disabled={busy === 'mail'}>{busy === 'mail' ? <Spinner /> : <Icon name="mail" />} E-mail me again</button>
        </div>
      </div>
      <div className="next-steps">
        <div className="card"><b>1 · Print</b><p className="muted" style={{ fontSize: '.92rem' }}>Print the PDF on A4. The QR lets anyone verify it.</p></div>
        <div className="card"><b>2 · Sign</b><p className="muted" style={{ fontSize: '.92rem' }}>Sign at “Signature of the Student”.</p></div>
        <div className="card"><b>3 · Submit</b><p className="muted" style={{ fontSize: '.92rem' }}>Hand the hard copy to the Office of the HoD, {dept?.short}.</p></div>
      </div>
      <div className="card pad" style={{ marginTop: 14 }}>
        <h3 style={{ marginBottom: 10 }}>Registered subjects</h3>
        <SubjectsTable subjects={reg.subjects} fallbackYear={reg.year} total={reg.totalCredits} />
        <p className="faint" style={{ marginTop: 12, fontSize: '.88rem' }}>Need a change? Registrations are locked after submission - please contact the Dean office (Academics), who can correct or re-open it.</p>
      </div>
      {preview && <FormPreview reg={reg} onClose={() => setPreview(false)} onDownload={PREVIEW ? undefined : download} />}
    </div>
  );
}

