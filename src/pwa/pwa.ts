import { useSyncExternalStore } from 'react';

interface PwaState {
  isOnline: boolean;
  /** A newer build is already stored; reloading opens it. */
  hasUpdate: boolean;
}

const UPDATE_CHECK_INTERVAL_MS = 30 * 60 * 1000;

let state: PwaState = { isOnline: true, hasUpdate: false };
const listeners = new Set<() => void>();

const setState = (changes: Partial<PwaState>) => {
  state = { ...state, ...changes };
  listeners.forEach((listener) => listener());
};

/** iPad identifies itself as a Mac, so the touch screen tells them apart. */
export const isIos = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

function registerServiceWorker() {
  // In development the cache would serve old code.
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

  navigator.serviceWorker.addEventListener('message', (event) => {
    if (event.data?.type === 'titular-build' && event.data.build !== __BUILD_ID__) setState({ hasUpdate: true });
  });

  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
      // An installed app can stay open for days: it looks for a new build when the user comes back to it.
      let lastCheck = Date.now();
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible' || Date.now() - lastCheck < UPDATE_CHECK_INTERVAL_MS) return;
        lastCheck = Date.now();
        registration.update().catch(() => undefined);
      });
    } catch (err) {
      console.warn('[pwa] The app works, but not without connection:', err);
    }
  });
}

/** Called once, before rendering. Installing the app is left to the browser and its own button. */
export function initPwa() {
  setState({ isOnline: navigator.onLine });
  window.addEventListener('online', () => setState({ isOnline: true }));
  window.addEventListener('offline', () => setState({ isOnline: false }));
  registerServiceWorker();
}

export const dismissUpdate = () => setState({ hasUpdate: false });

export function usePwa(): PwaState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state
  );
}
