import React from 'react';
import { ArrowRight, Newspaper } from 'lucide-react';
import { GeneratedNewsResult } from '../types';
import { publicationStatus, relativeTime } from '../utils/publications';
import { StatusChip } from './mobile/StatusChip';
import { PublishedToggle } from './PublishedToggle';

const SHOWN = 6;

interface RecentPublicationsProps {
  publications: GeneratedNewsResult[];
  onOpen: (item: GeneratedNewsResult) => void;
  onOpenAll: () => void;
  onSetPublished: (id: string, published: boolean) => void;
}

/** Desktop home: the latest publications, one click away from the editor. */
export const RecentPublications: React.FC<RecentPublicationsProps> = ({
  publications,
  onOpen,
  onOpenAll,
  onSetPublished,
}) => {
  if (publications.length === 0) return null;

  return (
    <section aria-labelledby="recent-publications" className="mx-auto max-w-6xl px-8 pb-12">
      <div className="flex items-center justify-between gap-4">
        <h2 id="recent-publications" className="text-xl text-brand-ink">
          Publicaciones recientes
        </h2>
        {publications.length > SHOWN && (
          <button
            type="button"
            onClick={onOpenAll}
            className="flex h-11 cursor-pointer items-center gap-1.5 text-sm font-semibold text-brand-navy underline underline-offset-4"
          >
            Ver las {publications.length} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-4 xl:grid-cols-3">
        {publications.slice(0, SHOWN).map((item) => (
          <li
            key={item.id}
            className="flex flex-col rounded-2xl border border-brand-navy/10 bg-white shadow-card transition-colors hover:border-brand-primary"
          >
            <button
              type="button"
              onClick={() => onOpen(item)}
              className="flex w-full flex-1 cursor-pointer gap-4 rounded-2xl p-4 pb-3 text-left"
            >
              <span className="relative flex h-24 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-brand-primary-soft">
                <Newspaper className="h-6 w-6 text-brand-primary-deep" aria-hidden="true" />
                {item.article?.mainImage && (
                  <img
                    src={item.article.mainImage}
                    alt=""
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-3 text-base font-bold leading-snug text-brand-ink">
                  {item.posts?.feed?.headline || item.article?.title || 'Sin título'}
                </span>
                <span className="mt-1 block truncate text-sm text-brand-navy/80">
                  {[item.article?.publisher, relativeTime(item.createdAt)].filter(Boolean).join(' · ')}
                </span>
              </span>
            </button>
            <div className="flex items-center justify-between gap-2 px-4 pb-4">
              <StatusChip status={publicationStatus(item)} />
              <PublishedToggle
                isPublished={publicationStatus(item) === 'published'}
                onChange={(published) => onSetPublished(item.id, published)}
                title={item.posts?.feed?.headline || item.article?.title}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};
