import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './Base.css';

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((regs) => {
    for (const reg of regs) reg.unregister();
  });
}

if ('caches' in window) {
  caches.keys().then((names) => {
    for (const name of names) caches.delete(name);
  });
}

// Если телефон достал старую страницу из оперативки (bfcache) при открытии вкладки — сбрасываем
window.addEventListener('pageshow', (e) => {
  if (e.persisted) {
    window.location.reload();
  }
});

// При самом первом открытии ссылки проверяем, не взял ли браузер index.html из дискового кэша GitHub Pages (10 мин)
const navEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
if (navEntry && navEntry.transferSize === 0 && !sessionStorage.getItem('__fresh_boot')) {
  sessionStorage.setItem('__fresh_boot', '1');
  fetch(window.location.href, { cache: 'reload' })
    .then(() => window.location.reload())
    .catch(() => {});
} else {
  sessionStorage.removeItem('__fresh_boot');
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
