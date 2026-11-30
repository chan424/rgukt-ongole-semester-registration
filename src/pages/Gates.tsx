import type { ReactNode } from 'react';
import { useApp } from '../App';
import { Icon } from '../components/Icon';
import { go } from '../lib/router';

export function Center({ children }: { children: ReactNode }) {
  return (
    <div className="wrap center-page">
      <div className="card pad raised">{children}</div>
    </div>
  );
}
export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="wrap" style={{ padding: '40px 20px' }} aria-busy="true">
      <div className="skeleton" style={{ height: 96, marginBottom: 18 }} />
      <div className="skeleton" style={{ height: 48, marginBottom: 12, width: '70%' }} />
      <div className="skeleton" style={{ height: 320 }} />
      <span className="sr-only">{label}</span>
    </div>
  );
}
export function NeedSignIn() {
  return (
    <Center>
      <div className="seal ok" style={{ background: 'var(--teal-soft)', color: 'var(--teal)' }}><Icon name="user" size={30} /></div>
      <h2>Please sign in first</h2>
      <p className="muted" style={{ margin: '10px 0 18px' }}>Use your @rguktong.ac.in Google account to continue.</p>
      <button className="btn" onClick={() => go('/')}>Go to sign in</button>
    </Center>
  );
}
export function Denied() {
  const { me, session, signOut } = useApp();
  if (!session) return <NeedSignIn />;
  return (
    <Center>
      <div className="seal bad"><Icon name="shield" size={30} /></div>
      <h2>This account can’t register here</h2>
      <p className="muted" style={{ margin: '10px 0 6px' }}>
        You signed in as <b>{session.email}</b>.
      </p>
      <p className="muted" style={{ marginBottom: 18 }}>
        {me?.reason || 'This portal is for students and the Dean / HoD offices.'} Students should use their ID account, for example <span className="mono">o231234@rguktong.ac.in</span>.
      </p>
      <button className="btn ghost" onClick={() => signOut()}><Icon name="logout" /> Use a different account</button>
    </Center>
  );
}
