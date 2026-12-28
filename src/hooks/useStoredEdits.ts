import { useEffect, useRef, useState } from 'react';
import { useDelayedSave } from './useDelayedSave';

interface StoredEditsOptions<T> {
  /** What is being edited: another one shows its own edits. */
  source: unknown;
  publicationId?: string;
  stored: T;
  /** null removes every edit. */
  save?: (publicationId: string, changes: T | null) => Promise<void>;
  onError: () => void;
}

/** The changes made by hand on a publication (its card or its texts), stored with it for the whole newsroom. */
export function useStoredEdits<T extends object>({ source, publicationId, stored, save, onError }: StoredEditsOptions<T>) {
  const [open, setOpen] = useState({ source, edits: stored });
  // Changed during render, so the edits of the previous one are never painted.
  if (open.source !== source) setOpen({ source, edits: stored });

  /** Changed fields that are not written yet. */
  const unsaved = useRef<Partial<T>>({});
  const { schedule, flush, cancel } = useDelayedSave();
  useEffect(() => flush, [source, flush]);

  const write = (id: string, changes: T | null) =>
    save?.(id, changes).catch((err) => {
      console.error('Error saving the changes:', err);
      onError();
    });

  const change = (changes: Partial<T>) => {
    setOpen((current) => ({ ...current, edits: { ...current.edits, ...changes } }));
    if (!publicationId || !save) return;
    unsaved.current = { ...unsaved.current, ...changes };
    schedule(() => {
      const pending = unsaved.current;
      unsaved.current = {};
      write(publicationId, pending as T);
    });
  };

  const reset = () => {
    cancel();
    unsaved.current = {};
    setOpen({ source, edits: {} as T });
    if (publicationId) write(publicationId, null);
  };

  return { edits: open.source === source ? open.edits : stored, change, reset };
}
