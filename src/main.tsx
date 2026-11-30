import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/app.css';
import { BRAND_LOGO } from './lib/brand';

// Refuse to run inside someone else's frame (click-jacking); GitHub Pages cannot send frame-ancestors.
if (window.top !== window.self) {
  document.documentElement.style.display = 'none';
  try { window.top!.location.href = window.self.location.href; } catch { /* cross-origin parent: stay hidden */ }
  throw new Error('framed');
}

// Favicon + home-screen icon from the inlined logo (keeps the repo text-only).
for (const rel of ['icon', 'apple-touch-icon']) {
  let l = document.querySelector<HTMLLinkElement>(`link[rel='${rel}']`);
  if (!l) { l = document.createElement('link'); l.rel = rel; document.head.appendChild(l); }
  l.href = BRAND_LOGO;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
