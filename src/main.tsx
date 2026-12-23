import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './Base.css';
import './Themes.css';
import './Themes2.css';

document.addEventListener(
  'touchend',
  () => {
    const el = document.activeElement;
    if (el instanceof HTMLElement && el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA') {
      el.blur();
    }
  },
  { passive: true }
);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
