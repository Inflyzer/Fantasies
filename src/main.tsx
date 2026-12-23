import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './Base.css';
import './Themes.css';
import './Themes2.css';

const killFocus = () => {
  const active = document.activeElement;
  if (active instanceof HTMLElement && active.tagName !== 'INPUT' && active.tagName !== 'TEXTAREA') {
    active.blur();
  }
};

document.addEventListener(
  'touchend',
  () => {
    killFocus();
    window.setTimeout(killFocus, 60);
  },
  { passive: true, capture: true }
);

document.addEventListener(
  'click',
  () => {
    killFocus();
    window.setTimeout(killFocus, 60);
  },
  true
);

window.addEventListener('focus', () => {
  killFocus();
  window.setTimeout(killFocus, 60);
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
