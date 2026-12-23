import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './Base.css';
import './Themes.css';
import './Themes2.css';

const releaseButton = (target: EventTarget | null) => {
  const el = target instanceof HTMLElement ? target.closest('button, a, [role="button"]') : null;
  if (el instanceof HTMLElement) {
    el.blur();
    el.style.pointerEvents = 'none';
    window.requestAnimationFrame(() => {
      el.style.pointerEvents = '';
    });
  }
  const active = document.activeElement;
  if (active instanceof HTMLElement && active.tagName !== 'INPUT' && active.tagName !== 'TEXTAREA') {
    active.blur();
  }
};

document.addEventListener('touchend', (e) => releaseButton(e.target), { passive: true, capture: true });
document.addEventListener('click', (e) => window.setTimeout(() => releaseButton(e.target), 0), true);
window.addEventListener('focus', () => {
  const active = document.activeElement;
  if (active instanceof HTMLElement && active.tagName !== 'INPUT' && active.tagName !== 'TEXTAREA') {
    active.blur();
  }
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
