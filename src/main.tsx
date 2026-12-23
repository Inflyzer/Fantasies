import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './Base.css';
import './Themes.css';
import './Themes2.css';

const dropFocus = () => {
  const el = document.activeElement;
  if (el instanceof HTMLElement && el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA') {
    el.blur();
  }
};

document.addEventListener(
  'touchstart',
  (e) => {
    const target = e.target as HTMLElement | null;
    if (!target?.closest('input, textarea')) {
      dropFocus();
    }
  },
  { passive: true }
);

document.addEventListener('touchend', () => window.setTimeout(dropFocus, 50), { passive: true });
document.addEventListener('click', () => window.setTimeout(dropFocus, 50), true);
window.addEventListener('focus', () => window.setTimeout(dropFocus, 50));

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
