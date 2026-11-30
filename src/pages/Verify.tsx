import { useEffect, useState } from 'react';
import { useApp } from '../App';
import { YEAR_LABEL, deptByCode, type YearCode } from '../shared/core';
import { api } from '../lib/api';
import { go } from '../lib/router';
import type { Verification } from '../lib/types';
import { Icon, Spinner } from '../components/Icon';
import { fmtDay } from './Landing';

export function VerifyPage() {
  const { route } = useApp();
  const [regId, setRegId] = useState(route.parts[1] || '');
  const [code, setCode] = useState(route.query.get('c') || '');
  const [res, setRes] = useState<Verification | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function check(id = regId, c = code) {
    if (!id || !c) return;
    setBusy(true);
    setErr('');
    try { setRes(await api.verify(id.trim(), c.trim())); } catch (e) { setErr(e instanceof Error ? e.message : 'Could not verify right now.'); } finally { setBusy(false); }
  }
  useEffect(() => { if (route.parts[1] && route.query.get('c')) check(route.parts[1], route.query.get('c')!); /* eslint-disable-next-line */ }, []);
  return (
    <div className="wrap">
      <div className="card raised verify-card">
        {res ? (
          <div style={{ textAlign: 'center' }} className="panel-enter">
            <div className={`seal ${res.valid ? 'ok' : 'bad'}`}><Icon name={res.valid ? 'shield' : 'warn'} size={34} /></div>
            <h2>{res.valid ? 'Genuine registration' : res.status ? `Registration ${res.status.toLowerCase()}` : 'Not a valid registration'}</h2>
            {res.regId ? (
              <>
                <p className="muted" style={{ marginTop: 6 }}>Issued by the RGUKT Ongole semester registration portal.</p>
                {res.test && <p style={{ marginTop: 8 }}><span className="testchip">TEST RECORD · not a valid student registration</span></p>}
                <dl className="review" style={{ textAlign: 'left', marginTop: 20 }}>
                  <div><dt>Registration No.</dt><dd className="mono">{res.regId}</dd></div>
                  <div><dt>Student</dt><dd>{res.name} · <span className="mono">{res.studentId}</span></dd></div>
                  <div><dt>Branch · Year</dt><dd>{deptByCode(res.dept || '')?.short} · {YEAR_LABEL[res.year as YearCode] || res.year}</dd></div>
                  <div><dt>Credits · Subjects</dt><dd>{res.totalCredits} · {res.subjects?.length}</dd></div>
                  <div><dt>Registered</dt><dd>{fmtDay(res.createdAt || '')} IST</dd></div>
                  {res.updatedAt && <div><dt>Last corrected</dt><dd>{fmtDay(res.updatedAt)} IST</dd></div>}
                </dl>
                <p className="faint" style={{ fontSize: '.84rem' }}>Subject codes: <span className="mono">{res.subjects?.join(', ')}</span></p>
              </>
            ) : (
              <p className="muted" style={{ marginTop: 8 }}>The registration number and verification code do not match our records. The form may be altered, outdated or mistyped.</p>
            )}
            <button className="btn ghost" style={{ marginTop: 18 }} onClick={() => { setRes(null); go('/verify'); }}>Verify another</button>
          </div>
        ) : (
          <>
            <div className="eyebrow">Verification</div>
            <h2 style={{ margin: '6px 0 6px' }}>Verify a registration form</h2>
            <p className="muted" style={{ marginBottom: 20 }}>Scan the QR on the form, or type the registration number and the verification code printed beside it.</p>
            <div className="field"><label htmlFor="rid">Registration No.</label><input id="rid" className="input mono" value={regId} onChange={(e) => setRegId(e.target.value.toUpperCase())} placeholder="ONG-202627-S2-CSE-E3-0001" /></div>
            <div className="field"><label htmlFor="vc">Verification code</label><input id="vc" className="input mono" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="XXXXX-XXXXX" /></div>
            {err && <div className="field"><span className="err">{err}</span></div>}
            <button className="btn" onClick={() => check()} disabled={busy || !regId || !code}>{busy ? <Spinner /> : <Icon name="shield" />} Verify</button>
          </>
        )}
      </div>
    </div>
  );
}
