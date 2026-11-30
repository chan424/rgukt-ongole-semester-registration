import { useEffect, useRef, useState } from 'react';
import { homeFor, useApp } from '../App';
import { ACADEMIC } from '../shared/core';
import { anyAccountMode, previewSession, renderGoogleButton, setAnyAccountMode } from '../lib/auth';
import { PREVIEW } from '../lib/env';
import { BRAND_LOGO } from '../lib/brand';
import { go } from '../lib/router';
import { Icon } from '../components/Icon';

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
          <b>Preview</b>
          <div className="faint" style={{ fontSize: '.88rem' }}>Sample accounts (preview only):</div>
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
  const steps: [string, string][] = [
    ['Sign in', 'Use your college Google account, e.g. o231234@rguktong.ac.in. Your year is detected from your ID.'],
    ['Choose branch & check details', 'Pick your department, enter your name as on your 10th class marks memo and your mobile number.'],
    ['Tick your subjects', 'Select the subjects you are registering for and accept the declaration.'],
    ['Submit', 'Press Submit & Register. Your registration form (PDF) downloads and is e-mailed to you. Print it and hand it to your HoD office.'],
  ];
  return (
    <section className="lp">
      <div className="lp-inner">
        <div className="lp-head">
          <img className="lp-logo" src={BRAND_LOGO} alt="" width="76" height="64" />
          <div className="eyebrow">RGUKT Ongole</div>
          <h1>Semester Registration</h1>
          <p className="lp-term">{ACADEMIC.semesterLabel} · {ACADEMIC.ayLabel}</p>
          <div className="lp-status">
            {st.isOpenNow ? (
              <span className="pill ok"><span className="dot live" /> Registration open{st.closesAt ? ` · closes ${fmtDay(st.closesAt)}` : ''}</span>
            ) : (
              <span className="pill bad"><span className="dot" /> Registration closed{st.opensAt && new Date(st.opensAt) > new Date() ? ` · opens ${fmtDay(st.opensAt)}` : ''}</span>
            )}
          </div>
        </div>
        <SignIn />
        <div className="lp-how">
          <h2>How to register</h2>
          <ol className="lp-steps">
            {steps.map(([t, d], i) => (
              <li key={t} style={{ animationDelay: `${0.12 + i * 0.07}s` }}>
                <span className="lp-n" aria-hidden="true">{i + 1}</span>
                <div>
                  <b>{t}</b>
                  <p>{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
