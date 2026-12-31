import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import './styles-paper.css';
import './cockpit.css';
import './adding-decimals.css';
import './cockpit-v4.css';
import './fab-location.css';
import './topic-list.css';
import './app-shell.css';
import './visual-upgrade.css';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Root element #root was not found.');

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Production only: cache the app shell so a reload works with no network.
// updateViaCache:'none' makes the browser check sw.js on every load. When a new worker takes
// over from an old one, reload once so the page cannot keep showing stale chalkboard HTML.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloaded) {
      reloaded = true;
      window.location.reload();
    }
  });
  navigator.serviceWorker.addEventListener('message', (event) => {
    if (event.data?.type === 'SW_UPDATED' && !reloaded) {
      reloaded = true;
      window.location.reload();
    }
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { updateViaCache: 'none' })
      .then((reg) => {
        const sendSkip = (worker: ServiceWorker | null) => worker?.postMessage({ type: 'SKIP_WAITING' });
        if (reg.waiting) sendSkip(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) sendSkip(nw);
          });
        });
        reg.update().catch(() => {
          // Offline: the current worker keeps serving the cached shell.
        });
      })
      .catch(() => {
        // Offline cache is optional. The app still runs when it is not available.
      });
  });
}
