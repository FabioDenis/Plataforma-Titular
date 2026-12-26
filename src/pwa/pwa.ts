import { useSyncExternalStore } from 'react';

/** Chrome and Edge event that opens the install dialog; Safari has no equivalent. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface PwaState {
  isOnline: boolean;
  /** A newer build is already stored; reloading opens it. */
  hasUpdate: boolean;
  /** How this browser installs the app: its own dialog, the steps of iPhone, or not possible / already installed. */
  install: 'prompt' | 'ios-steps' | null;
}

const UPDATE_CHECK_INTERVAL_MS = 30 * 60 * 1000;

let state: PwaState = { isOnline: true, hasUpdate: false, install: null };
let installPrompt: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();

const setState = (changes: Partial<PwaState>) => {
  state = { ...state, ...changes };
  listeners.forEach((listener) => listener());
};

/** iPad identifies itself as a Mac, so the touch screen tells them apart. */
export const isIos = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

const isInstalled = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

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

/** Called once, before rendering: the browser may offer the installation before the first component mounts. */
export function initPwa() {
  setState({ isOnline: navigator.onLine, install: !isInstalled() && isIos() ? 'ios-steps' : null });
  window.addEventListener('online', () => setState({ isOnline: true }));
  window.addEventListener('offline', () => setState({ isOnline: false }));
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt = event as InstallPromptEvent;
    setState({ install: 'prompt' });
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    setState({ install: null });
  });
  registerServiceWorker();
}

export async function promptInstall() {
  const prompt = installPrompt;
  if (!prompt) return;
  // The browser accepts each event only once; it sends a new one if the user can still install.
  installPrompt = null;
  setState({ install: null });
  await prompt.prompt();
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
