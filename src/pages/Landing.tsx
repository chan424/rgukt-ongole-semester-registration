import { useEffect, useRef, useState } from 'react';
import { homeFor, useApp } from '../App';
import { ACADEMIC, DEPARTMENTS, YEAR_LABEL, departmentsFor, engineeringYear, subjectsFor, sumCredits, type YearCode } from '../shared/core';
import { anyAccountMode, previewSession, renderGoogleButton, setAnyAccountMode } from '../lib/auth';
import { PREVIEW } from '../lib/env';
import { BRAND_LOGO } from '../lib/brand';
import { go } from '../lib/router';
import { Icon } from '../components/Icon';
import { Stamp } from '../components/ui';

export function fmtDay(iso: string) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
}

const DEMOS = [
  { email: 'o231042@rguktong.ac.in', name: 'Demo Student (E2)', label: 'Student · O23 → E2', sub: '2nd year, any branch' },
  { email: 'o224417@rguktong.ac.in', name: 'Demo Student (E3)', label: 'Student · O22 → E3', sub: '3rd year' },
  { email: 'ncs@rguktong.ac.in', name: 'Dean Office (demo)', label: 'Super admin', sub: 'Full dashboard + edits' },
  { email: 'hodcse@rguktong.ac.in', name: 'HoD CSE (demo)', label: 'HoD · CSE', sub: 'CSE-only statistics' },
  { email: 'tester@example.com', name: 'Test Account (demo)', label: 'Test account · Gmail → CSE E2', sub: 'Allow-listed non-college account, marked TEST', wide: true },
];

function SignIn() {
  const { signIn, session, me, meLoading } = useApp();
  const ref = useRef<HTMLDivElement>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (PREVIEW || session || !ref.current) return;
    renderGoogleButton(ref.current, signIn, Math.min(320, ref.current.offsetWidth || 300)).catch((e) => setErr(e.message));
  }, [session, signIn]);

  if (session) {
    return (
      <div className="signin-box">
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <div>
            <div className="faint" style={{ fontSize: '.85rem' }}>Signed in as</div>
            <b>{session.email}</b>
          </div>
          <button className="btn" disabled={meLoading} onClick={() => go(homeFor(me))}>
            {me?.role === 'student' ? 'Continue to registration' : me?.role === 'rejected' ? 'Continue' : 'Open dashboard'} <Icon name="arrowR" />
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="signin-box">
      {PREVIEW ? (
        <>
          <b>Try the preview</b>
          <div className="faint" style={{ fontSize: '.88rem' }}>Google sign-in switches on once the Dean office connects the backend. Pick a sample account:</div>
          <div className="demo-grid">
            {DEMOS.map((d) => (
              <button key={d.email} className="demo-btn" style={'wide' in d ? { gridColumn: '1 / -1' } : undefined} onClick={() => signIn(previewSession(d.email, d.name))}>
                <b>{d.label}</b>
                <span>{d.sub}</span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="gbtn" ref={ref} aria-label="Sign in with Google" />
          {err && <div className="field"><span className="err">{err}</span></div>}
        </>
      )}
      <div className="fine"><Icon name="lock" size={13} /> Only <b>@rguktong.ac.in</b> accounts. We never see your password.</div>
      {!PREVIEW && (
        <button type="button" className="linkish fine" onClick={() => setAnyAccountMode(!anyAccountMode())}>
          {anyAccountMode() ? 'Back to college accounts only' : 'Approved test account? Show all Google accounts'}
        </button>
      )}
    </div>
  );
}

export function Landing() {
  const { config } = useApp();
  const st = config.settings;
  const cur = config.curriculum;
  const years = (['E2', 'E3', 'E4'] as YearCode[]).filter((y) => cur[y]);
  const sample = subjectsFor(cur, 'E3', 'CSE').slice(0, 6);
  const batches = [21, 22, 23, 24].map((b) => ({ b, y: engineeringYear(b) }));
  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <div className="eyebrow">Office of the Dean of Academics · RGUKT Ongole</div>
            <h1 style={{ marginTop: 14 }}>
              Semester registration,<br />
              <em>signed, stamped</em> &amp; in your inbox.
            </h1>
            <p className="lede">
              Sign in with your college Google account, choose your branch, tick your {ACADEMIC.semesterLabel} subjects and receive your
              registration form as a PDF, verified by the Dean office. It takes about three minutes.
            </p>
            <div className="status-row">
              {st.isOpenNow ? (
                <span className="pill ok"><span className="dot live" /> Registration open{st.closesAt ? ` · closes ${fmtDay(st.closesAt)}` : ''}</span>
              ) : (
                <span className="pill bad"><span className="dot" /> Registration closed{st.opensAt && new Date(st.opensAt) > new Date() ? ` · opens ${fmtDay(st.opensAt)}` : ''}</span>
              )}
              <span className="pill teal">{ACADEMIC.semesterLabel} · {ACADEMIC.ayLabel}</span>
              <span className="pill">E2 · E3 · E4</span>
            </div>
            <SignIn />
          </div>
          <div className="paper-stack" aria-hidden="true">
            <div className="paper back" />
            <div className="paper mid" />
            <div className="paper front">
              <div className="ph">
                <img src={BRAND_LOGO} alt="" />
                <div>
                  <b>Rajiv Gandhi University of Knowledge Technologies</b>
                  <small>RGUKT Ongole, RGUKT-A.P.</small>
                </div>
              </div>
              <div className="pt">STUDENT REGISTRATION FORM FOR {ACADEMIC.semesterLabel}, AY {ACADEMIC.ayShort}</div>
              <div className="pl">
                <span><b>ID:</b> O22XXXX</span><span><b>NAME:</b> YOUR NAME</span>
                <span><b>BRANCH:</b> CSE</span><span><b>YEAR:</b> E3</span>
              </div>
              <table>
                <thead><tr><th>SNO</th><th>SUBCODE</th><th>SUBNAME</th><th>CR</th></tr></thead>
                <tbody>
                  {sample.map((s, i) => (
                    <tr key={s.id}><td>{i + 1}</td><td>{s.code}</td><td>{s.name.slice(0, 30)}</td><td>{s.credits}</td></tr>
                  ))}
                </tbody>
              </table>
              <div className="lines"><i style={{ width: '92%' }} /><i style={{ width: '78%' }} /><i style={{ width: '85%' }} /><i style={{ width: '40%' }} /></div>
              <div className="stampmini"><Stamp /></div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <div>
              <div className="eyebrow">How it works</div>
              <h2 style={{ marginTop: 8 }}>Four calm steps</h2>
            </div>
          </div>
          <div className="steps">
            {[
              ['Sign in', 'Use your college account, e.g. o231234@rguktong.ac.in. Your year is read from your ID automatically.'],
              ['Choose branch', 'Pick your department. Your subjects and credits for this semester appear instantly.'],
              ['Tick & declare', 'Enter your name as on your 10th class marks memo and your mobile, tick your subjects and accept the declaration.'],
              ['Get your form', 'Your PDF, verified by the Dean office, arrives in your inbox. Print it and hand it to your HoD office.'],
            ].map(([t, d], i) => (
              <div className="card step-card" key={t}>
                <div className="n">{i + 1}</div>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap two-col">
          <div className="card pad">
            <div className="eyebrow">Your batch decides your year</div>
            <h2 style={{ margin: '8px 0 14px' }}>{ACADEMIC.ayLabel}</h2>
            <table className="batch-table">
              <thead><tr><th>ID starts with</th><th>Year</th><th>Example</th></tr></thead>
              <tbody>
                {batches.map(({ b, y }) => (
                  <tr key={b}>
                    <td><b className="mono">O{b}</b></td>
                    <td>{y >= 2 && y <= 4 && cur[`E${y}`] ? YEAR_LABEL[`E${y}` as YearCode] : <span className="faint">Not in this registration</span>}</td>
                    <td className="mono faint">o{b}4728@…</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="card pad">
            <div className="eyebrow">For the Dean office &amp; HoDs</div>
            <h2 style={{ margin: '8px 0 10px' }}>Live dashboards, no spreadsheets to chase</h2>
            <p className="muted">
              The Dean office sees every registration, edits records, re-opens forms, controls the registration window and downloads
              Excel / CSV and PDFs. Each HoD sees only their own department. Sign in with your official account above.
            </p>
            <div className="status-row" style={{ marginTop: 16 }}>
              <span className="pill teal"><Icon name="chart" size={14} /> Stats by year, branch &amp; day</span>
              <span className="pill teal"><Icon name="download" size={14} /> Excel, CSV, PDFs</span>
              <span className="pill teal"><Icon name="shield" size={14} /> Audit log of every edit</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <div>
              <div className="eyebrow">Branches &amp; subjects</div>
              <h2 style={{ marginTop: 8 }}>Published for {ACADEMIC.semesterLabel}</h2>
              <p>Subjects come from the department subject lists. Your exact list appears after you sign in.</p>
            </div>
          </div>
          <div className="dept-grid">
            {DEPARTMENTS.filter((d) => years.some((y) => departmentsFor(cur, y).includes(d.code))).map((d) => (
              <div className="card dept-card" key={d.code}>
                <div className="code">{d.short}</div>
                <div className="faint" style={{ fontSize: '.9rem' }}>{d.name}</div>
                <div className="yrs">
                  {years.map((y) => {
                    const s = subjectsFor(cur, y, d.code);
                    return s.length ? (
                      <span key={y} className="pill" title={`${s.length} subjects`}>{y} · {sumCredits(s)} cr</span>
                    ) : (
                      <span key={y} className="pill" style={{ opacity: 0.5 }}>{y} · n/a</span>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
