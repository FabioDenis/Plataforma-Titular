import { useEffect, useRef, useSyncExternalStore } from 'react';

/** Same limit as Tailwind's `lg`: from there up the editor has room for controls and card side by side. */
const MOBILE_QUERY = '(width < 64rem)';

const subscribeToMobileQuery = (onChange: () => void) => {
  const query = window.matchMedia(MOBILE_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

export function useIsMobile(): boolean {
  return useSyncExternalStore(subscribeToMobileQuery, () => window.matchMedia(MOBILE_QUERY).matches);
}

/**
 * Makes the phone's back button close the open screen instead of leaving the app. It adds one browser history
 * entry while `isOpen`, and removes it when the screen is closed from the UI.
 */
export function useBackToClose(isOpen: boolean, onClose: () => void) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    let closedByBack = false;
    window.history.pushState({ titularScreen: true }, '');
    const handlePop = () => {
      closedByBack = true;
      onCloseRef.current();
    };
    window.addEventListener('popstate', handlePop);
    return () => {
      window.removeEventListener('popstate', handlePop);
      if (!closedByBack) window.history.back();
    };
  }, [isOpen]);
}

/**
 * Publishes the visible area as `--app-height` / `--app-top`. On iPhone the on-screen keyboard covers the page
 * without resizing it, so full-height screens and bottom sheets use these values to stay above the keyboard.
 */
export function useVisibleViewport(enabled: boolean) {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!enabled || !viewport) return;
    const root = document.documentElement;
    const update = () => {
      root.style.setProperty('--app-height', `${viewport.height}px`);
      root.style.setProperty('--app-top', `${viewport.offsetTop}px`);
    };
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
      root.style.removeProperty('--app-height');
      root.style.removeProperty('--app-top');
    };
  }, [enabled]);
}

let scrollLocks = 0;

/** Keeps the page behind a full-screen view or a sheet from scrolling. */
export function useScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    scrollLocks += 1;
    document.documentElement.classList.add('scroll-locked');
    return () => {
      scrollLocks -= 1;
      if (scrollLocks === 0) document.documentElement.classList.remove('scroll-locked');
    };
  }, [locked]);
}
