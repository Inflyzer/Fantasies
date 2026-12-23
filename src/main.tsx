import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './Base.css';
import './Themes.css';
import './Themes2.css';

const clearButtonFocus = () => {
  window.setTimeout(() => {
    const el = document.activeElement;
    if (el instanceof HTMLElement && el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA') {
      el.blur();
    }
  }, 0);
};

document.addEventListener('click', clearButtonFocus, true);
window.addEventListener('focus', clearButtonFocus);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
