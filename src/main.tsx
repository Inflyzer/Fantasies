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
