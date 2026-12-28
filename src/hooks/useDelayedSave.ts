import { useEffect, useMemo, useRef } from 'react';

const SAVE_DELAY_MS = 800;

/**
 * Saves once the user stops changing something. What is still waiting is saved right away when the component goes
 * away or the page is hidden: on a phone, switching apps may close it.
 */
export function useDelayedSave() {
  const pending = useRef<{ timer: number; save: () => void } | null>(null);

  const actions = useMemo(() => {
    const cancel = () => {
      if (pending.current) clearTimeout(pending.current.timer);
      pending.current = null;
    };
    const flush = () => {
      const save = pending.current?.save;
      cancel();
      save?.();
    };
    const schedule = (save: () => void) => {
      cancel();
      pending.current = { save, timer: window.setTimeout(flush, SAVE_DELAY_MS) };
    };
    return { cancel, flush, schedule };
  }, []);

  useEffect(() => {
    const handleVisibility = () => document.visibilityState === 'hidden' && actions.flush();
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      actions.flush();
    };
  }, [actions]);

  return actions;
}
