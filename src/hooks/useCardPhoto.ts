import React, { useEffect, useRef, useState } from 'react';
import { compressPhoto, DEFAULT_FRAMING, PhotoFraming, StoredPhoto } from '../utils/storedPhoto';

export interface PhotoStore {
  load: (publicationId: string) => Promise<StoredPhoto | null>;
  /** null removes it. */
  save: (publicationId: string, photo: StoredPhoto | null) => Promise<void>;
  saveFraming: (publicationId: string, framing: PhotoFraming) => Promise<void>;
}

const FRAMING_SAVE_DELAY_MS = 800;

interface CardPhotoOptions {
  /** Another article starts over: a photo never passes from one to the next. */
  article: unknown;
  publicationId?: string;
  hasStoredPhoto: boolean;
  store?: PhotoStore;
  onError: (message: string) => void;
}

/** The photo uploaded for the open publication and its framing, stored for the whole newsroom. */
export function useCardPhoto({ article, publicationId, hasStoredPhoto, store, onError }: CardPhotoOptions) {
  const [photo, setPhoto] = useState<string | null>(null);
  const [framing, setFraming] = useState<PhotoFraming>(DEFAULT_FRAMING);
  const [isLoading, setIsLoading] = useState(false);

  const latest = useRef({ publicationId, hasStoredPhoto, store, onError, photo, framing });
  latest.current = { publicationId, hasStoredPhoto, store, onError, photo, framing };
  /** Changes when the photo on screen is no longer the one being loaded or read. */
  const version = useRef(0);
  /** Writes go one after the other, so the last change is the one that stays. */
  const writes = useRef<Promise<void>>(Promise.resolve());
  const pendingFraming = useRef<{ timer: number; save: () => void } | null>(null);

  const flushFraming = () => {
    const pending = pendingFraming.current;
    if (!pending) return;
    clearTimeout(pending.timer);
    pendingFraming.current = null;
    pending.save();
  };

  useEffect(() => {
    const current = ++version.current;
    const { publicationId: id, hasStoredPhoto: isStored, store: source } = latest.current;
    setPhoto(null);
    setFraming(DEFAULT_FRAMING);
    setIsLoading(false);
    if (id && isStored && source) {
      setIsLoading(true);
      // A photo removed or changed a moment ago may still be on its way.
      writes.current
        .then(() => source.load(id))
        .then(
          (stored) => {
            if (version.current !== current) return;
            if (stored) {
              const { image, ...storedFraming } = stored;
              setPhoto(image);
              setFraming(storedFraming);
            }
            setIsLoading(false);
          },
          (err) => {
            console.error('Error loading the photo:', err);
            if (version.current !== current) return;
            setIsLoading(false);
            latest.current.onError('No se pudo cargar la foto guardada. Revisá tu conexión y volvé a abrir la publicación.');
          }
        );
    }
    return () => {
      version.current += 1;
      flushFraming();
    };
  }, [article]);

  const write = (action: () => Promise<void>, errorMessage?: string) => {
    writes.current = writes.current.then(action).catch((err) => {
      console.error('Error saving the photo:', err);
      if (errorMessage) latest.current.onError(errorMessage);
    });
  };

  const changeFraming = (changes: Partial<PhotoFraming>) => {
    const next = { ...latest.current.framing, ...changes };
    latest.current.framing = next;
    setFraming(next);
    const { publicationId: id, store: target, photo: hasPhoto } = latest.current;
    if (!hasPhoto || !id || !target) return;
    if (pendingFraming.current) clearTimeout(pendingFraming.current.timer);
    const save = () => write(() => target.saveFraming(id, next));
    pendingFraming.current = { save, timer: window.setTimeout(flushFraming, FRAMING_SAVE_DELAY_MS) };
  };

  const upload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Without this, choosing the same file again after removing it does nothing.
    e.target.value = '';
    if (!file) return;
    const current = ++version.current;
    setIsLoading(false);
    const { publicationId: id, store: target } = latest.current;
    const reader = new FileReader();
    reader.onload = () => {
      if (version.current !== current) return;
      const image = reader.result as string;
      latest.current.photo = image;
      setPhoto(image);
      if (!id || !target) return;
      write(async () => {
        const jpeg = await compressPhoto(image);
        const sameArticle = latest.current.publicationId === id;
        await target.save(id, { image: jpeg, ...(sameArticle ? latest.current.framing : DEFAULT_FRAMING) });
      }, 'La foto está en la placa pero no se pudo guardar: si cerrás la publicación, vas a tener que subirla de nuevo.');
    };
    reader.readAsDataURL(file);
  };

  const remove = () => {
    version.current += 1;
    if (pendingFraming.current) clearTimeout(pendingFraming.current.timer);
    pendingFraming.current = null;
    latest.current.photo = null;
    setPhoto(null);
    const { publicationId: id, store: target } = latest.current;
    if (id && target) write(() => target.save(id, null), 'No se pudo quitar la foto guardada. Revisá tu conexión e intentá de nuevo.');
  };

  return { photo, framing, isLoading, changeFraming, upload, remove };
}
