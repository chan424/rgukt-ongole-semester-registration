import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './Icon';
import { formHtml } from '../lib/files';
import type { RegistrationRecord } from '../lib/types';

// ---------------- toasts ----------------
type Tone = 'info' | 'ok' | 'bad';
interface ToastItem { id: number; text: string; tone: Tone }
const ToastCtx = createContext<(text: string, tone?: Tone) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const push = useCallback((text: string, tone: Tone = 'info') => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x.slice(-2), { id, text, tone }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), tone === 'bad' ? 6500 : 4200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast ${t.tone}`}>
            <Icon name={t.tone === 'bad' ? 'warn' : t.tone === 'ok' ? 'check' : 'info'} />
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

// ---------------- modal / drawer ----------------
function useEscape(onClose: () => void) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', k);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
}
export function Modal({ title, onClose, children, wide, label }: { title: ReactNode; onClose: () => void; children: ReactNode; wide?: boolean; label?: string }) {
  useEscape(onClose);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={label || (typeof title === 'string' ? title : 'Dialog')} tabIndex={-1} ref={ref}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="iconbtn" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
export function Drawer({ title, onClose, children }: { title: ReactNode; onClose: () => void; children: ReactNode }) {
  useEscape(onClose);
  return (
    <div className="scrim drawer-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : 'Details'}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="iconbtn" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
        </div>
        {children}
      </aside>
    </div>
  );
}

/** Shows the official form (same HTML as the PDF) and lets the user print / save it as PDF. */
export function FormPreview({ reg, onClose, onDownload }: { reg: RegistrationRecord; onClose: () => void; onDownload?: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  return (
    <Modal title={`Registration form · ${reg.studentId}`} onClose={onClose} wide>
      <iframe ref={frame} className="form-frame" title="Registration form" srcDoc={formHtml(reg)} />
      <div className="actions" style={{ marginTop: 14 }}>
        <span className="faint" style={{ fontSize: '.88rem' }}>Tip: choose “Save as PDF” in the print dialog to keep a copy.</span>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {onDownload && <button className="btn ghost sm" onClick={onDownload}><Icon name="download" /> Download PDF</button>}
          <button className="btn sm" onClick={() => frame.current?.contentWindow?.print()}><Icon name="print" /> Print / Save as PDF</button>
        </div>
      </div>
    </Modal>
  );
}

export function Stamp({ big, press, sub = 'RGUKT Ongole · SEM-2' }: { big?: boolean; press?: boolean; sub?: string }) {
  return (
    <div className={`stamp ${big ? 'big' : ''} ${press ? 'press' : ''}`} aria-label="Verified by Dean Office">
      <div className="s1">VERIFIED BY</div>
      <div className="s1">DEAN OFFICE</div>
      <div className="s2">{sub}</div>
    </div>
  );
}

export function Banner({ tone = 'info', children, className = '' }: { tone?: string; children: ReactNode; className?: string }) {
  return (
    <div className={`banner ${tone} ${className}`} role={tone === 'bad' ? 'alert' : undefined}>
      <Icon name={tone === 'warn' || tone === 'bad' ? 'warn' : tone === 'success' ? 'check' : 'info'} />
      <div>{children}</div>
    </div>
  );
}
