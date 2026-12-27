import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './Palettes.css';
import './Layout.css';
import './Hubstyle.css';
import './Feedbase.css';
import './Roomstyle.css';
import './Formstyle.css';
import './Chatstyle.css';
import './Audiostyle.css';
import './Herostyle.css';
import './Gridstyle.css';
import './Slidecss.css';
import './Tabstyle.css';

if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
  const rawVibrate = navigator.vibrate.bind(navigator);
  navigator.vibrate = (pattern: VibratePattern) => {
    if ((window as any).__allowPhotoVibrate) {
      (window as any).__allowPhotoVibrate = false;
      return rawVibrate(pattern);
    }
    return false;
  };
}

document.addEventListener(
  'contextmenu',
  (e) => {
    const target = e.target as HTMLElement | null;
    if (target) {
      const tag = target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable) {
        return;
      }
    }
    e.preventDefault();
  },
  true
);

const blurActiveControl = () => {
  const el = document.activeElement as HTMLElement | null;
  if (!el || el === document.body) return;
  const tag = el.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable) return;
  el.blur();
};

document.addEventListener('pointerup', blurActiveControl, true);
document.addEventListener('touchend', blurActiveControl, true);
document.addEventListener('click', blurActiveControl, true);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const swUrl = `${import.meta.env.BASE_URL}sw.js`;
    navigator.serviceWorker.register(swUrl).catch(() => {});
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
