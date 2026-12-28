import { useEffect, useRef, useState } from 'react';
import { CardEdits } from '../utils/cardEdits';
import { useDelayedSave } from './useDelayedSave';

interface CardEditsOptions {
  /** Another article shows its own edits. */
  article: unknown;
  publicationId?: string;
  stored: CardEdits;
  /** null removes every edit. */
  save?: (publicationId: string, changes: CardEdits | null) => Promise<void>;
  onError: (message: string) => void;
}

/** The changes made by hand on the open card, stored with its publication for the whole newsroom. */
export function useCardEdits({ article, publicationId, stored, save, onError }: CardEditsOptions) {
  const [open, setOpen] = useState({ article, edits: stored });
  // Changed during render, so the card is never painted with the edits of the previous article.
  if (open.article !== article) setOpen({ article, edits: stored });

  /** Changed fields that are not written yet. */
  const unsaved = useRef<CardEdits>({});
  const { schedule, flush, cancel } = useDelayedSave();
  useEffect(() => flush, [article, flush]);

  const write = (id: string, changes: CardEdits | null) =>
    save?.(id, changes).catch((err) => {
      console.error('Error saving the card:', err);
      onError('No se pudieron guardar los cambios de la placa. Si cerrás la publicación, se pierden.');
    });

  const change = (changes: CardEdits) => {
    setOpen((current) => ({ ...current, edits: { ...current.edits, ...changes } }));
    if (!publicationId || !save) return;
    unsaved.current = { ...unsaved.current, ...changes };
    schedule(() => {
      const pending = unsaved.current;
      unsaved.current = {};
      write(publicationId, pending);
    });
  };

  const reset = () => {
    cancel();
    unsaved.current = {};
    setOpen({ article, edits: {} });
    if (publicationId) write(publicationId, null);
  };

  return { edits: open.article === article ? open.edits : stored, change, reset };
}
