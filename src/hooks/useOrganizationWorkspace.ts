import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { getClientDb } from '../lib/firebase';
import { useOrganization } from '../context/OrganizationContext';
import { DEFAULT_IDENTITY } from '../data/sampleIdentities';
import { GeneratedNewsResult, OrganizationIdentity, OutletBranding, SocialPostsOutput } from '../types';
import type { PhotoStore } from './useCardPhoto';
import { CardEdits, cardEditsUpdate } from '../utils/cardEdits';
import { restoreLineBreaks } from '../utils/lineBreaks';
import { readStoredPhoto } from '../utils/storedPhoto';
import { CaptionEdits, buildLongCaptionsUpdate, LongCaptionsResult } from '../utils/captionLengths';

const HISTORY_LIMIT = 50;
// Firestore allows at most 500 writes per batch, and each entry takes two: itself and its photo.
const DELETE_BATCH_SIZE = 200;

export const DEFAULT_BRANDING: OutletBranding = {
  name: 'Tu Medio Digital',
  accentColor: '#2563eb',
  themeStyle: 'dark',
};

// Browser keys from the single-user era. Their owner is unknown, so they are discarded, never migrated.
const LEGACY_STORAGE_PREFIXES = ['newsflow_ai_', 'hermes_active_official_template_', 'hermes_tmpl_custom_', 'hermes_custom_templates_'];

function clearLegacyBrowserStorage() {
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && LEGACY_STORAGE_PREFIXES.some((prefix) => key.startsWith(prefix))) keys.push(key);
    }
    keys.forEach((key) => localStorage.removeItem(key));
  } catch {
    // Storage may be unavailable (private mode); nothing to clean then.
  }
}

/** Firestore rejects undefined values; JSON round-tripping drops them. */
function toFirestore<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

export interface OrganizationWorkspace {
  ready: boolean;
  /** False until the first history snapshot (or its error), so an empty list is never shown while loading. */
  historyReady: boolean;
  identities: OrganizationIdentity[];
  activeIdentityId: string;
  branding: OutletBranding;
  history: GeneratedNewsResult[];
  saveIdentity: (identity: OrganizationIdentity) => Promise<void>;
  deleteIdentity: (id: string) => Promise<void>;
  setActiveIdentityId: (id: string) => Promise<void>;
  saveBranding: (branding: OutletBranding) => Promise<void>;
  addHistoryItem: (item: GeneratedNewsResult, replaceSameUrl?: boolean) => Promise<void>;
  saveLongCaptions: (historyId: string, posts: SocialPostsOutput, longs: LongCaptionsResult) => Promise<void>;
  setPublished: (historyId: string, published: boolean) => Promise<void>;
  saveThumbnail: (historyId: string, thumbnail: string) => Promise<void>;
  photoStore: PhotoStore;
  saveCardEdits: (historyId: string, changes: CardEdits | null) => Promise<void>;
  saveCaptionEdits: (historyId: string, changes: CaptionEdits | null) => Promise<void>;
  deleteHistoryItem: (id: string) => Promise<void>;
  clearHistory: () => Promise<void>;
}

/**
 * The newsroom workspace shared by every member of the active organization:
 * organizations/{orgId}/identities, organizations/{orgId}/history and the
 * organization's activeIdentityId and branding fields. Nothing is kept in browser storage,
 * so two accounts on the same browser never see each other's data.
 */
export function useOrganizationWorkspace(): OrganizationWorkspace {
  const { organization, updateOrganization } = useOrganization();
  const orgId = organization?.id || null;
  const orgName = organization?.name;

  const [identities, setIdentities] = useState<OrganizationIdentity[]>([]);
  const [history, setHistory] = useState<GeneratedNewsResult[]>([]);
  const [identitiesLoaded, setIdentitiesLoaded] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const seededOrgRef = useRef<string | null>(null);
  const orgNameRef = useRef(orgName);
  orgNameRef.current = orgName;

  useEffect(() => {
    clearLegacyBrowserStorage();
  }, []);

  useEffect(() => {
    setIdentities([]);
    setHistory([]);
    setIdentitiesLoaded(false);
    setHistoryLoaded(false);
    if (!orgId) return;

    const db = getClientDb();
    const identitiesRef = collection(db, 'organizations', orgId, 'identities');
    const unsubIdentities = onSnapshot(
      identitiesRef,
      (snap) => {
        const list = snap.docs.map((d) => ({ ...(d.data() as OrganizationIdentity), id: d.id }));
        list.sort((a, b) => (a.id === DEFAULT_IDENTITY.id ? -1 : b.id === DEFAULT_IDENTITY.id ? 1 : a.name.localeCompare(b.name)));
        setIdentities(list);
        setIdentitiesLoaded(true);

        // A newsroom without identities gets the default one, named after the newsroom.
        if (list.length === 0 && !snap.metadata.fromCache && seededOrgRef.current !== orgId) {
          seededOrgRef.current = orgId;
          const seed: OrganizationIdentity = {
            ...DEFAULT_IDENTITY,
            name: orgNameRef.current || DEFAULT_IDENTITY.name,
            updatedAt: new Date().toISOString(),
          };
          // Transactional create-if-missing: concurrent members never overwrite each other's edits.
          const seedRef = doc(identitiesRef, seed.id);
          runTransaction(db, async (transaction) => {
            if ((await transaction.get(seedRef)).exists()) return;
            transaction.set(seedRef, toFirestore(seed));
          }).catch((err) => console.error('Error creating the default identity:', err));
        }
      },
      (err) => console.error('Error loading identities:', err)
    );

    const historyQuery = query(
      collection(db, 'organizations', orgId, 'history'),
      orderBy('createdAt', 'desc'),
      limit(HISTORY_LIMIT)
    );
    const unsubHistory = onSnapshot(
      historyQuery,
      (snap) => {
        setHistory(
          snap.docs.map((d) => {
            const item = d.data() as GeneratedNewsResult;
            return { ...item, posts: restoreLineBreaks(item.posts), id: d.id };
          })
        );
        setHistoryLoaded(true);
      },
      (err) => {
        console.error('Error loading history:', err);
        setHistoryLoaded(true);
      }
    );

    return () => {
      unsubIdentities();
      unsubHistory();
    };
  }, [orgId]);

  const requireOrgId = useCallback(() => {
    if (!orgId) throw new Error('No hay un medio activo.');
    return orgId;
  }, [orgId]);

  const saveIdentity = useCallback(
    async (identity: OrganizationIdentity) => {
      const id = requireOrgId();
      await setDoc(doc(getClientDb(), 'organizations', id, 'identities', identity.id), toFirestore(identity));
    },
    [requireOrgId]
  );

  const deleteIdentity = useCallback(
    async (identityId: string) => {
      const id = requireOrgId();
      await deleteDoc(doc(getClientDb(), 'organizations', id, 'identities', identityId));
    },
    [requireOrgId]
  );

  const setActiveIdentityId = useCallback(
    async (identityId: string) => {
      await updateOrganization({ activeIdentityId: identityId });
    },
    [updateOrganization]
  );

  const saveBranding = useCallback(
    async (branding: OutletBranding) => {
      await updateOrganization({ branding: toFirestore(branding) });
    },
    [updateOrganization]
  );

  const addHistoryItem = useCallback(
    async (item: GeneratedNewsResult, replaceSameUrl = false) => {
      const id = requireOrgId();
      const db = getClientDb();
      const batch = writeBatch(db);
      if (replaceSameUrl && item.article.url) {
        history
          .filter((h) => h.article?.url === item.article.url && h.id !== item.id)
          .forEach((h) => {
            batch.delete(doc(db, 'organizations', id, 'history', h.id));
            batch.delete(doc(db, 'organizations', id, 'historyPhotos', h.id));
          });
      }
      batch.set(doc(db, 'organizations', id, 'history', item.id), toFirestore(item));
      await batch.commit();
    },
    [requireOrgId, history]
  );

  /**
   * Stores the on-demand long captions in a history entry by updating only their dotted field paths, so a
   * concurrent change to the rest of the entry is never overwritten. Only networks with lengths in `posts` (the
   * generation the texts were requested for) are written: a network without lengths has no selector and needs no
   * long. Fails if the entry was deleted meanwhile instead of recreating it.
   */
  const saveLongCaptions = useCallback(
    async (historyId: string, posts: SocialPostsOutput, longs: LongCaptionsResult) => {
      const id = requireOrgId();
      const update = buildLongCaptionsUpdate(posts, longs);
      if (Object.keys(update).length === 0) return;
      await updateDoc(doc(getClientDb(), 'organizations', id, 'history', historyId), update);
    },
    [requireOrgId]
  );

  // Updates only the mark; it fails if the entry was deleted meanwhile instead of recreating it.
  const setPublished = useCallback(
    async (historyId: string, published: boolean) => {
      const id = requireOrgId();
      await updateDoc(doc(getClientDb(), 'organizations', id, 'history', historyId), {
        publishedAt: published ? new Date().toISOString() : deleteField(),
      });
    },
    [requireOrgId]
  );

  const saveThumbnail = useCallback(
    async (historyId: string, thumbnail: string) => {
      const id = requireOrgId();
      await updateDoc(doc(getClientDb(), 'organizations', id, 'history', historyId), { thumbnail });
    },
    [requireOrgId]
  );

  const saveCardEdits = useCallback(
    async (historyId: string, changes: CardEdits | null) => {
      const id = requireOrgId();
      await updateDoc(doc(getClientDb(), 'organizations', id, 'history', historyId), changes ? cardEditsUpdate(changes) : { cardEdits: deleteField() });
    },
    [requireOrgId]
  );

  const saveCaptionEdits = useCallback(
    async (historyId: string, changes: CaptionEdits | null) => {
      const id = requireOrgId();
      const update = changes
        ? Object.fromEntries(Object.entries(changes).map(([key, value]) => [`captionEdits.${key}`, value ?? deleteField()]))
        : { captionEdits: deleteField() };
      await updateDoc(doc(getClientDb(), 'organizations', id, 'history', historyId), update);
    },
    [requireOrgId]
  );

  const photoStore = useMemo<PhotoStore>(
    () => ({
      load: async (historyId) => {
        const snap = await getDoc(doc(getClientDb(), 'organizations', requireOrgId(), 'historyPhotos', historyId));
        return readStoredPhoto(snap.data());
      },
      // The mark and the photo change together; if the entry was deleted meanwhile, no loose photo is left.
      save: async (historyId, photo) => {
        const id = requireOrgId();
        const db = getClientDb();
        const batch = writeBatch(db);
        const photoRef = doc(db, 'organizations', id, 'historyPhotos', historyId);
        batch.update(doc(db, 'organizations', id, 'history', historyId), { hasPhoto: photo ? true : deleteField() });
        if (photo) batch.set(photoRef, { ...photo });
        else batch.delete(photoRef);
        await batch.commit();
      },
      saveFraming: async (historyId, { zoom, offsetX, offsetY }) => {
        await updateDoc(doc(getClientDb(), 'organizations', requireOrgId(), 'historyPhotos', historyId), { zoom, offsetX, offsetY });
      },
    }),
    [requireOrgId]
  );

  const deleteHistoryItem = useCallback(
    async (historyId: string) => {
      const id = requireOrgId();
      const db = getClientDb();
      const batch = writeBatch(db);
      batch.delete(doc(db, 'organizations', id, 'history', historyId));
      batch.delete(doc(db, 'organizations', id, 'historyPhotos', historyId));
      await batch.commit();
    },
    [requireOrgId]
  );

  // Deletes the whole shared history, not only the most recent entries shown on screen.
  const clearHistory = useCallback(async () => {
    const id = requireOrgId();
    const db = getClientDb();
    const all = await getDocs(collection(db, 'organizations', id, 'history'));
    for (let i = 0; i < all.docs.length; i += DELETE_BATCH_SIZE) {
      const batch = writeBatch(db);
      all.docs.slice(i, i + DELETE_BATCH_SIZE).forEach((d) => {
        batch.delete(d.ref);
        batch.delete(doc(db, 'organizations', id, 'historyPhotos', d.id));
      });
      await batch.commit();
    }
  }, [requireOrgId]);

  const storedActiveId = typeof organization?.activeIdentityId === 'string' ? organization.activeIdentityId : '';
  const activeIdentityId = identities.some((i) => i.id === storedActiveId)
    ? storedActiveId
    : identities[0]?.id || DEFAULT_IDENTITY.id;

  const storedBranding = organization?.branding;
  const branding: OutletBranding =
    storedBranding && typeof storedBranding === 'object' ? { ...DEFAULT_BRANDING, ...storedBranding } : DEFAULT_BRANDING;

  return {
    ready: Boolean(orgId) && identitiesLoaded,
    historyReady: Boolean(orgId) && historyLoaded,
    identities,
    activeIdentityId,
    branding,
    history,
    saveIdentity,
    deleteIdentity,
    setActiveIdentityId,
    saveBranding,
    addHistoryItem,
    saveLongCaptions,
    setPublished,
    saveThumbnail,
    photoStore,
    saveCardEdits,
    saveCaptionEdits,
    deleteHistoryItem,
    clearHistory,
  };
}
