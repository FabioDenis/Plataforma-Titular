import React, { useState } from 'react';
import type { CaptionEdits } from '../../utils/captionLengths';
import type { PhotoStore } from '../../hooks/useCardPhoto';
import type { CardEdits } from '../../utils/cardEdits';
import { ArrowLeft } from 'lucide-react';
import { useScrollLock } from '../../hooks/useMobileShell';
import { NewsArticleData, OrganizationIdentity, OutletBranding, SocialPostsOutput } from '../../types';
import { CaptionPlatform } from '../../utils/captionLengths';
import { PublicationStatus } from '../../utils/publications';
import { CaptionsTabs, LongCaptionsResult } from '../CaptionsTabs';
import { ExtractedArticleCard } from '../ExtractedArticleCard';
import { HashtagsAndMetadata } from '../HashtagsAndMetadata';
import { VisualCardPreview } from '../VisualCardPreview';
import { StatusChip } from './StatusChip';

const TABS = [
  { id: 'card', label: 'Placa' },
  { id: 'texts', label: 'Textos' },
  { id: 'hashtags', label: 'Hashtags' },
  { id: 'article', label: 'Noticia' },
] as const;

type DetailTab = (typeof TABS)[number]['id'];

interface PublicationDetailProps {
  /** The screen stays mounted while closed, so going back to the inbox never loses the card edits. */
  isOpen: boolean;
  onClose: () => void;
  article: NewsArticleData;
  posts: SocialPostsOutput;
  branding: OutletBranding;
  activeIdentity: OrganizationIdentity;
  status: PublicationStatus;
  onSetPublished: (published: boolean) => void;
  onExported: (cardPng: string, hasOwnPhoto: boolean) => void;
  publicationId?: string;
  hasStoredPhoto: boolean;
  photoStore: PhotoStore;
  title: string;
  cardEdits: CardEdits;
  captionEdits: CaptionEdits;
  onSaveCaptionEdits: (publicationId: string, changes: CaptionEdits | null) => Promise<void>;
  onSaveCardEdits: (publicationId: string, changes: CardEdits | null) => Promise<void>;
  onRequestLongCaptions: () => Promise<LongCaptionsResult>;
}

export const PublicationDetail: React.FC<PublicationDetailProps> = ({
  isOpen,
  onClose,
  article,
  posts,
  branding,
  activeIdentity,
  status,
  onSetPublished,
  onExported,
  publicationId,
  hasStoredPhoto,
  photoStore,
  title,
  cardEdits,
  captionEdits,
  onSaveCaptionEdits,
  onSaveCardEdits,
  onRequestLongCaptions,
}) => {
  const [tab, setTab] = useState<DetailTab>('card');
  const [captions, setCaptions] = useState<Record<CaptionPlatform, string> | null>(null);
  useScrollLock(isOpen);

  const paneClass = 'touch-targets min-h-0 flex-1 overflow-y-auto overscroll-contain py-4';

  return (
    <main
      hidden={!isOpen}
      aria-label="Publicación"
      className="visible-viewport fixed inset-x-0 z-30 flex flex-col bg-brand-base text-brand-ink"
    >
      <header className="safe-top flex shrink-0 items-center gap-1 bg-white pr-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Volver a la bandeja"
          className="flex h-14 w-12 shrink-0 cursor-pointer items-center justify-center text-brand-ink"
        >
          <ArrowLeft className="h-6 w-6" />
        </button>
        <h1 className="min-w-0 flex-1 truncate text-base text-brand-ink">{title}</h1>
        <StatusChip status={status} />
      </header>

      <div role="group" aria-label="Partes de la publicación" className="flex shrink-0 border-b border-brand-navy/15 bg-white px-2">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => setTab(id)}
            className={`h-12 flex-1 cursor-pointer border-b-3 text-sm ${
              tab === id ? 'border-brand-primary font-bold text-brand-ink' : 'border-transparent font-medium text-brand-navy/80'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <VisualCardPreview
        layout="mobile"
        isActive={isOpen && tab === 'card'}
        onRequestActive={() => setTab('card')}
        isScreenOpen={isOpen}
        posts={posts}
        article={article}
        branding={branding}
        activeIdentity={activeIdentity}
        captions={captions}
        isPublished={status === 'published'}
        onSetPublished={onSetPublished}
        onExported={onExported}
        publicationId={publicationId}
        hasStoredPhoto={hasStoredPhoto}
        photoStore={photoStore}
        cardEdits={cardEdits}
        onSaveCardEdits={onSaveCardEdits}
      />
      <div hidden={tab !== 'texts'} className={paneClass}>
        <CaptionsTabs
          posts={posts}
          callToAction={activeIdentity.editorial?.callToAction}
          onRequestLongCaptions={onRequestLongCaptions}
          onCaptionsChange={setCaptions}
          publicationId={publicationId}
          captionEdits={captionEdits}
          onSaveCaptionEdits={onSaveCaptionEdits}
        />
      </div>
      <div hidden={tab !== 'hashtags'} className={paneClass}>
        <HashtagsAndMetadata posts={posts} article={article} />
      </div>
      <div hidden={tab !== 'article'} className={paneClass}>
        <ExtractedArticleCard article={article} />
      </div>
    </main>
  );
};
