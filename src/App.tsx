import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import curriculumJson from './data/curriculum.json';
import { ACADEMIC, type Curriculum } from './shared/core';
import { api } from './lib/api';
import { googleSignOut, isExpired, loadSession, saveSession } from './lib/auth';
import { PREVIEW } from './lib/env';
import { BRAND_LOGO } from './lib/brand';
import { go, useRoute, type Route } from './lib/router';
import { ApiError, type ConfigData, type Me, type Session } from './lib/types';
import { Icon } from './components/Icon';
import { Banner, ToastProvider, useToast } from './components/ui';
import { Landing } from './pages/Landing';
import { StudentPage } from './pages/Student';
import { AdminPage } from './pages/Admin';
import { VerifyPage } from './pages/Verify';
import { Denied } from './pages/Gates';
import { LegalPage } from './pages/Legal';
import { CONTACT_EMAIL, SERVICE_NAME } from './shared/core';

interface Ctx {
  config: ConfigData;
  session: Session | null;
  me: Me | null;
  meLoading: boolean;
  signIn: (s: Session) => void;
  signOut: (msg?: string) => void;
  refreshMe: () => Promise<Me | null>;
  setMe: (m: Me) => void;
  handleError: (e: unknown) => void;
  route: Route;
  backendOk: boolean | null;
}
const AppCtx = createContext<Ctx>(null as unknown as Ctx);
export const useApp = () => useContext(AppCtx);

const fallbackConfig: ConfigData = {
  term: ACADEMIC,
  settings: { open: true, opensAt: '', closesAt: '', announcement: '', tone: 'info', isOpenNow: true },
  curriculum: curriculumJson as Curriculum,
};

export const homeFor = (m: Me | null) => (!m ? '/' : m.role === 'student' ? '/register' : m.role === 'rejected' ? '/denied' : '/admin');

function Shell() {
  const route = useRoute();
  const toast = useToast();
  const [config, setConfig] = useState<ConfigData>(fallbackConfig);
  const [configWarn, setConfigWarn] = useState('');
  const [backendOk, setBackendOk] = useState<boolean | null>(PREVIEW ? true : null);
  const [session, setSession] = useState<Session | null>(loadSession);
  const [me, setMe] = useState<Me | null>(null);
  const [meLoading, setMeLoading] = useState(!!session);

  useEffect(() => {
    if (PREVIEW) return;
    let cancelled = false;
    const load = () => api.config().then(
      (c) => { if (!cancelled) { setConfig(c); setBackendOk(true); setConfigWarn(''); } },
      () => {
        if (cancelled) return;
        // Keep a config that already loaded (e.g. a tab left open) rather than dropping features on a blip.
        setBackendOk((ok) => {
          if (ok === true) return true;
          setConfigWarn('Registration will reopen shortly.');
          return false;
        });
      },
    );
    load();
    const onVis = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', load);
    return () => { cancelled = true; document.removeEventListener('visibilitychange', onVis); window.removeEventListener('focus', load); };
  }, []);

  const signOut = useCallback((msg?: string) => {
    googleSignOut();
    saveSession(null);
    try { sessionStorage.clear(); } catch { /* ignore */ } // shared lab computers: drop drafts + cached PDFs
    setSession(null);
    setMe(null);
    if (msg) toast(msg, 'info');
    go('/');
  }, [toast]);

  const handleError = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError && e.code === 'AUTH') return signOut(e.message);
      toast(e instanceof Error ? e.message : 'Something went wrong.', 'bad');
    },
    [signOut, toast],
  );

  const refreshMe = useCallback(async () => {
    const s = loadSession();
    if (!s) return null;
    setMeLoading(true);
    try {
      const m = await api.me(s);
      setMe(m);
      if (m.settings) setConfig((c) => ({ ...c, settings: m.settings }));
      return m;
    } catch (e) {
      if (e instanceof ApiError && e.code === 'FORBIDDEN') {
        const m: Me = { email: s.email, name: s.name, role: 'rejected', depts: [], settings: config.settings, reason: e.message };
        setMe(m);
        return m;
      }
      handleError(e);
      return null;
    } finally {
      setMeLoading(false);
    }
  }, [handleError, config.settings]);

  const signIn = useCallback(
    (s: Session) => {
      saveSession(s);
      setSession(s);
      refreshMe().then((m) => m && go(homeFor(m)));
    },
    [refreshMe],
  );

  useEffect(() => {
    if (session) refreshMe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Google ID tokens live ~1 hour: sign out politely when it expires.
  useEffect(() => {
    if (!session) return;
    const t = setInterval(() => isExpired(session) && signOut('Your session ended. Please sign in again to continue.'), 20_000);
    return () => clearInterval(t);
  }, [session, signOut]);

  const ctx: Ctx = { config, session, me, meLoading, signIn, signOut, refreshMe, setMe, handleError, route, backendOk };
  const p = route.parts[0] || '';
  let page;
  if (p === 'verify') page = <VerifyPage />;
  else if (p === 'register' || p === 'my') page = <StudentPage />;
  else if (p === 'admin') page = <AdminPage />;
  else if (p === 'denied') page = <Denied />;
  else if (p === 'privacy' || p === 'terms') page = <LegalPage />;
  else page = <Landing />;

  const s = config.settings;
  return (
    <AppCtx.Provider value={ctx}>
      {PREVIEW && (
        <div className="ribbon no-print">
          <b>Preview mode</b> · sample data only<span className="hide-sm">, nothing is saved to Google Sheets or e-mailed</span>
        </div>
      )}
      <header className="topbar">
        <div className="wrap">
          <a className="brand" href="#/" aria-label="RGUKT Ongole semester registration - home">
            <img src={BRAND_LOGO} alt="" width="44" height="37" />
            <span style={{ minWidth: 0 }}>
              <span className="brand-name">RGUKT Ongole</span>
              <span className="brand-sub" style={{ display: 'block' }}>Semester Registration · {ACADEMIC.semesterLabel} · {ACADEMIC.ayLabel}</span>
            </span>
          </a>
          <span className="spacer" />
          {me && me.role !== 'rejected' && (
            <nav className="nav" aria-label="Main">
              {me.role === 'student' ? (
                <a href="#/register" aria-current={p === 'register' || p === 'my' ? 'page' : undefined}>My registration</a>
              ) : (
                <a href="#/admin" aria-current={p === 'admin' ? 'page' : undefined}>Dashboard</a>
              )}
            </nav>
          )}
          {session ? (
            <div className="userchip">
              <span className="avatar" aria-hidden="true">{session.picture ? <img src={session.picture} alt="" referrerPolicy="no-referrer" /> : (session.name || session.email)[0]?.toUpperCase()}</span>
              <span className="who">{session.name || session.email.split('@')[0]}<small>{session.email}</small></span>
              <button className="iconbtn" onClick={() => signOut()} aria-label="Sign out" title="Sign out"><Icon name="logout" /></button>
            </div>
          ) : (
            <a className="btn ghost sm" href="#/verify">Verify a form</a>
          )}
        </div>
      </header>
      {s.announcement && (
        <Banner tone={s.tone === 'warn' ? 'warn' : s.tone === 'success' ? 'success' : 'info'} className="announce no-print">{s.announcement}</Banner>
      )}
      {configWarn && <Banner tone="info" className="announce">{configWarn}</Banner>}
      <main>{page}</main>
      <footer className="site no-print">
        <div className="wrap">
          <div>
            <b style={{ color: 'var(--ink-2)' }}>Rajiv Gandhi University of Knowledge Technologies - Ongole</b>
            <div>Santhanuthalapadu (V&amp;M), Prakasam District, Andhra Pradesh - 523225</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div>Office of the Dean of Academics</div>
            <div><a href="#/verify">Verify a registration</a> · <a href="https://www.rguktong.ac.in" target="_blank" rel="noreferrer">rguktong.ac.in</a></div>
          </div>
          <p className="official">
            This is an official {SERVICE_NAME} service, operated by the institution.
            Contact: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            {' · '}<a href="#/privacy">Privacy</a>
            {' · '}<a href="#/terms">Terms</a>
          </p>
        </div>
      </footer>
    </AppCtx.Provider>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <Shell />
    </ToastProvider>
  );
}
