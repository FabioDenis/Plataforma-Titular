import React, { useState } from 'react';
import { Download, Loader2, MoreVertical, Newspaper, Plus, Search, Send, Trash2, Undo2, WifiOff, X } from 'lucide-react';
import titularStudioLogo from '../../assets/titular-studio-logo.png';
import { GeneratedNewsResult } from '../../types';
import { filterPublications, PublicationFilter, publicationStatus, relativeTime } from '../../utils/publications';
import { BottomSheet } from './BottomSheet';
import { StatusChip } from './StatusChip';

const FILTERS: { id: PublicationFilter; label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: 'ready', label: 'Listas' },
  { id: 'published', label: 'Publicadas' },
];

const headlineOf = (item: GeneratedNewsResult) => item.posts?.feed?.headline || item.article?.title || 'Sin título';

interface PublicationsInboxProps {
  organizationName: string;
  isSignedIn: boolean;
  isReady: boolean;
  isOnline: boolean;
  /** Offers installing the app; absent when it is installed, not possible or already declined. */
  onInstall?: () => void;
  onDismissInstall: () => void;
  publications: GeneratedNewsResult[];
  /** Current step while a publication is being generated, or null. */
  generatingStep: string | null;
  error: string | null;
  onSignIn: () => void;
  onNew: () => void;
  onOpen: (item: GeneratedNewsResult) => void;
  onDelete: (id: string) => void;
  onSetPublished: (id: string, published: boolean) => void;
}

export const PublicationsInbox: React.FC<PublicationsInboxProps> = ({
  organizationName,
  isSignedIn,
  isReady,
  isOnline,
  onInstall,
  onDismissInstall,
  publications,
  generatingStep,
  error,
  onSignIn,
  onNew,
  onOpen,
  onDelete,
  onSetPublished,
}) => {
  const [filter, setFilter] = useState<PublicationFilter>('all');
  const [search, setSearch] = useState('');
  const [menuItem, setMenuItem] = useState<GeneratedNewsResult | null>(null);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  const visible = filterPublications(publications, filter, search);

  const openMenu = (item: GeneratedNewsResult) => {
    setIsConfirmingDelete(false);
    setMenuItem(item);
  };

  const clearFilters = () => {
    setFilter('all');
    setSearch('');
  };

  return (
    <main className="mx-auto max-w-2xl px-4 pb-44 pt-3">
      <div className="flex items-center justify-between gap-3">
        <img src={titularStudioLogo} alt="Titular Studio" width={1153} height={431} className="-ml-1 h-11 w-auto" />
        {isSignedIn && <span className="min-w-0 truncate text-sm font-medium text-brand-navy/80">{organizationName}</span>}
      </div>
      <h1 className="mt-3 text-2xl text-brand-ink">Publicaciones</h1>

      {error && (
        <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {error}
        </p>
      )}

      {!isOnline && (
        <p role="status" className="mt-3 flex items-start gap-2.5 rounded-xl bg-brand-navy p-3 text-sm text-white">
          <WifiOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          Sin conexión. Podés seguir editando lo que tengas abierto; para generar y descargar hace falta internet.
        </p>
      )}

      {onInstall && isSignedIn && (
        <div className="mt-3 flex items-center gap-1 rounded-2xl border border-brand-navy/15 bg-white pl-4">
          <Download className="h-5 w-5 shrink-0 text-brand-primary-deep" aria-hidden="true" />
          <button
            type="button"
            onClick={onInstall}
            className="min-h-12 flex-1 cursor-pointer px-2 text-left text-sm font-bold text-brand-ink"
          >
            Instalá Titular en tu celular
          </button>
          <button
            type="button"
            onClick={onDismissInstall}
            aria-label="No instalar por ahora"
            className="flex h-12 w-11 shrink-0 cursor-pointer items-center justify-center text-brand-navy/80"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {!isSignedIn ? (
        <div className="mt-8 rounded-2xl border border-brand-navy/15 bg-white p-6 text-center">
          <p className="text-base font-semibold text-brand-ink">Pegá el link de una noticia y armá la publicación</p>
          <p className="mt-1 text-sm text-brand-navy/80">
            Titular genera la placa y los textos con la identidad de tu medio. Ingresá para empezar.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="mt-5 h-12 w-full cursor-pointer rounded-xl bg-brand-primary text-base font-bold text-brand-ink"
          >
            Ingresar
          </button>
        </div>
      ) : (
        <>
          {publications.length > 0 && (
            <>
              <div className="relative mt-3">
                <Search className="pointer-events-none absolute inset-y-0 left-3.5 my-auto h-5 w-5 text-brand-navy/60" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar por título o medio"
                  aria-label="Buscar publicaciones"
                  className="h-12 w-full rounded-xl border border-brand-navy/20 bg-white pl-11 pr-3 text-brand-ink placeholder-brand-navy/60"
                />
              </div>
              <div role="group" aria-label="Filtrar por estado" className="mt-3 flex gap-2">
                {FILTERS.map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={filter === id}
                    onClick={() => setFilter(id)}
                    className={`h-11 cursor-pointer rounded-full border px-4 text-sm font-semibold ${
                      filter === id
                        ? 'border-brand-primary-deep bg-brand-primary text-brand-ink'
                        : 'border-brand-navy/20 bg-white text-brand-navy'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </>
          )}

          {generatingStep !== null && (
            <p role="status" className="mt-4 flex items-center gap-3 rounded-2xl border border-brand-primary/50 bg-white p-4 text-sm text-brand-ink">
              <Loader2 className="h-5 w-5 shrink-0 animate-spin text-brand-primary-deep" />
              Generando la publicación. Va a aparecer acá cuando esté lista.
            </p>
          )}

          {!isOnline && publications.length === 0 ? (
            <p className="mt-10 text-center text-base text-brand-navy">Tus publicaciones aparecen cuando vuelva la conexión.</p>
          ) : !isReady ? (
            <div role="status" aria-label="Cargando publicaciones" className="mt-4 space-y-3">
              {[0, 1, 2].map((row) => (
                <div key={row} className="h-24 rounded-2xl bg-brand-navy/5 motion-safe:animate-pulse" />
              ))}
            </div>
          ) : publications.length === 0 ? (
            generatingStep === null && (
              <div className="mt-8 rounded-2xl border border-brand-navy/15 bg-white p-6 text-center">
                <Newspaper className="mx-auto h-8 w-8 text-brand-primary-deep" />
                <p className="mt-3 text-base font-semibold text-brand-ink">Todavía no hay publicaciones</p>
                <p className="mt-1 text-sm text-brand-navy/80">Empezá pegando el link de una noticia de tu medio.</p>
                <button
                  type="button"
                  onClick={onNew}
                  className="mt-5 h-12 w-full cursor-pointer rounded-xl bg-brand-primary text-base font-bold text-brand-ink"
                >
                  Crear la primera
                </button>
              </div>
            )
          ) : visible.length === 0 ? (
            <div className="mt-8 text-center">
              <p className="text-base font-semibold text-brand-ink">
                {search.trim() ? `Nada coincide con “${search.trim()}”` : filter === 'published' ? 'Todavía no marcaste ninguna como publicada' : 'No quedan publicaciones pendientes'}
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-2 h-11 cursor-pointer px-4 text-sm font-bold text-brand-navy underline underline-offset-4"
              >
                Ver todas
              </button>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {visible.map((item) => (
                <li key={item.id} className="flex rounded-2xl border border-brand-navy/10 bg-white shadow-card">
                  <button
                    type="button"
                    onClick={() => onOpen(item)}
                    className="flex min-w-0 flex-1 cursor-pointer gap-3 rounded-2xl p-3 text-left"
                  >
                    <span className="relative flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-brand-navy/10">
                      <Newspaper className="h-6 w-6 text-brand-navy/50" aria-hidden="true" />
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
                      <span className="line-clamp-3 text-base font-bold leading-snug text-brand-ink">{headlineOf(item)}</span>
                      <span className="mt-1 mb-1.5 block truncate text-sm text-brand-navy/80">
                        {[item.article?.publisher, relativeTime(item.createdAt)].filter(Boolean).join(' · ')}
                      </span>
                      <StatusChip status={publicationStatus(item)} />
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openMenu(item)}
                    aria-label={`Más opciones de ${headlineOf(item)}`}
                    className="flex h-12 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-brand-navy/80"
                  >
                    <MoreVertical className="h-5 w-5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            onClick={onNew}
            aria-label="Nueva publicación"
            className="fab fixed right-4 z-30 flex h-16 w-16 cursor-pointer items-center justify-center rounded-2xl bg-brand-primary text-brand-ink shadow-raised"
          >
            <Plus className="h-7 w-7" />
          </button>
        </>
      )}

      <BottomSheet isOpen={menuItem !== null} onClose={() => setMenuItem(null)} title="Opciones">
        {menuItem && (
          <>
            <p className="line-clamp-2 text-sm text-brand-navy/80">{headlineOf(menuItem)}</p>
            <button
              type="button"
              onClick={() => {
                onSetPublished(menuItem.id, publicationStatus(menuItem) !== 'published');
                setMenuItem(null);
              }}
              className="mt-3 flex min-h-14 w-full cursor-pointer items-center gap-3 border-t border-brand-navy/10 text-left text-base font-medium text-brand-ink"
            >
              {publicationStatus(menuItem) === 'published' ? (
                <>
                  <Undo2 className="h-5 w-5 text-brand-navy/70" /> Volver a “Lista”
                </>
              ) : (
                <>
                  <Send className="h-5 w-5 text-brand-navy/70" /> Marcar como publicada
                </>
              )}
            </button>
            {isConfirmingDelete ? (
              <div className="border-t border-brand-navy/10 pt-3">
                <p className="text-sm text-brand-ink">Se borra para todo el medio y no se puede recuperar.</p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsConfirmingDelete(false)}
                    className="h-12 flex-1 cursor-pointer rounded-xl border border-brand-navy/20 text-base font-semibold text-brand-ink"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(menuItem.id);
                      setMenuItem(null);
                    }}
                    className="h-12 flex-1 cursor-pointer rounded-xl bg-rose-700 text-base font-bold text-white"
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsConfirmingDelete(true)}
                className="flex min-h-14 w-full cursor-pointer items-center gap-3 border-t border-brand-navy/10 text-left text-base font-medium text-rose-700"
              >
                <Trash2 className="h-5 w-5" /> Eliminar
              </button>
            )}
          </>
        )}
      </BottomSheet>
    </main>
  );
};
