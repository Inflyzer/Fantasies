import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './Palettes.css';
import './Skin.css';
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

const isEditableElement = (el: HTMLElement | null): boolean => {
  if (!el) return false;
  if (el.isContentEditable) return true;
  if (el.tagName === 'TEXTAREA') return true;
  if (el.tagName === 'INPUT') {
    const type = ((el as HTMLInputElement).type || 'text').toLowerCase();
    return ![
      'button',
      'submit',
      'reset',
      'checkbox',
      'radio',
      'range',
      'file',
      'color',
      'image',
      'hidden',
    ].includes(type);
  }
  return false;
};

let hasInputHistoryGuard = false;
let closingInputByBack = false;

document.addEventListener(
  'focusin',
  (e) => {
    const target = e.target as HTMLElement | null;
    if (!isEditableElement(target)) return;
    if (!hasInputHistoryGuard && !window.history.state?.__inputFocus) {
      hasInputHistoryGuard = true;
      window.history.pushState(
        { ...(window.history.state || {}), __inApp: true, __inputFocus: true },
        '',
        window.location.href
      );
    }
  },
  true
);

document.addEventListener(
  'focusout',
  () => {
    window.setTimeout(() => {
      const active = document.activeElement as HTMLElement | null;
      if (isEditableElement(active)) return;
      if (hasInputHistoryGuard && !closingInputByBack) {
        hasInputHistoryGuard = false;
        if (window.history.state?.__inputFocus) {
          window.history.back();
        }
      }
    }, 30);
  },
  true
);

window.addEventListener(
  'popstate',
  (e: PopStateEvent) => {
    const active = document.activeElement as HTMLElement | null;
    if (isEditableElement(active) && hasInputHistoryGuard) {
      e.stopImmediatePropagation();
      hasInputHistoryGuard = false;
      closingInputByBack = true;
      active!.blur();
      window.setTimeout(() => {
        closingInputByBack = false;
      }, 60);
    } else {
      hasInputHistoryGuard = false;
    }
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
