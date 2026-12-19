import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { appPath } from './lib/routes';
import './index.css';

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(appPath('sw.js')).catch(() => {
      // Ignore service worker registration failures in restricted environments
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
