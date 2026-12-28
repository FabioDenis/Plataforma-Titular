import React, { useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { UrlForm } from './components/UrlForm';
import { ExtractedArticleCard } from './components/ExtractedArticleCard';
import { VisualCardPreview } from './components/VisualCardPreview';
import { CaptionsTabs, LongCaptionsResult } from './components/CaptionsTabs';
import { mergeLongCaptions } from './utils/captionLengths';
import { HashtagsAndMetadata } from './components/HashtagsAndMetadata';
import { HistoryDrawer } from './components/HistoryDrawer';
import { BrandingModal } from './components/BrandingModal';
import { IntegrationsModal } from './components/IntegrationsModal';
import { IdentitySection } from './components/IdentitySection';
import { RecentPublications } from './components/RecentPublications';
import { SplashScreen, WelcomeScreen } from './components/WelcomeScreen';
import { AdminNewsroomsPanel } from './components/AdminNewsroomsPanel';
import { EmailVerificationBanner } from './components/EmailVerificationBanner';
import { TeamModal } from './components/TeamModal';
import { AdminWorkspaceBanner } from './components/AdminWorkspaceBanner';
import { AccountSheet } from './components/mobile/AccountSheet';
import { MobileTabBar } from './components/mobile/MobileTabBar';
import { NewPublicationSheet } from './components/mobile/NewPublicationSheet';
import { PublicationDetail } from './components/mobile/PublicationDetail';
import { PublicationsInbox } from './components/mobile/PublicationsInbox';
import { UpdateNotice } from './components/UpdateNotice';
import { usePwa } from './pwa/pwa';
import { requestErrorMessage } from './utils/requestError';
import { AuthProvider, useAuth } from './context/AuthContext';
import { OrganizationProvider, useOrganization } from './context/OrganizationContext';
import {
  NewsArticleData,
  SocialPostsOutput,
  OutletBranding,
  GeneratedNewsResult,
  SampleNewsItem,
  OrganizationIdentity,
} from './types';
import { DEFAULT_IDENTITY } from './data/sampleIdentities';
import { useOrganizationWorkspace } from './hooks/useOrganizationWorkspace';
import { useBackToClose, useIsMobile, useVisibleViewport } from './hooks/useMobileShell';
import { CaptionPlatform } from './utils/captionLengths';
import { publicationStatus, publicationTitle, shouldStoreThumbnail } from './utils/publications';
import { readCardEdits } from './utils/cardEdits';
import { readCaptionEdits } from './utils/captionLengths';
import { createCardThumbnail } from './utils/cardThumbnail';
import { Newspaper, CheckCircle2, Building2 } from 'lucide-react';

/** Whether this device had a session: decides what to show in the second it takes to check it. */
const HAD_SESSION_KEY = 'titular_had_session';

function readFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function writeFlag(key: string, value: boolean) {
  try {
    if (value) localStorage.setItem(key, '1');
    else localStorage.removeItem(key);
  } catch {
    // Private mode: the app works the same, without remembering it.
  }
}

function MainAppContent() {
  const {
    user,
    loading: isAuthLoading,
    authFetch,
    isAdmin,
    logout,
  } = useAuth();

  const { organization } = useOrganization();

  // Identity, branding and history belong to the active newsroom (Firestore), shared by its members.
  const workspace = useOrganizationWorkspace();
  const { identities, activeIdentityId, branding, history } = workspace;

  const [activeView, setActiveView] = useState<'generator' | 'identity'>('generator');

  const [currentArticle, setCurrentArticle] = useState<NewsArticleData | null>(null);
  const [currentPosts, setCurrentPosts] = useState<SocialPostsOutput | null>(null);
  // History entry shown on screen, so on-demand additions (long captions) are saved into it.
  const [currentHistoryItem, setCurrentHistoryItem] = useState<GeneratedNewsResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Modals / Drawers
  const [isBrandingOpen, setIsBrandingOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isIntegrationsOpen, setIsIntegrationsOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [isTeamOpen, setIsTeamOpen] = useState(false);

  // Text shown for each network, so publishing uses the edited version.
  const [shownCaptions, setShownCaptions] = useState<Record<CaptionPlatform, string> | null>(null);

  // Phone shell: the inbox is the home screen; the result opens as its own screen on top.
  const isMobile = useIsMobile();
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isResultOpen, setIsResultOpen] = useState(false);
  // Read when the generation ends, long after the handler was created.
  const isNewOpenRef = useRef(isNewOpen);
  isNewOpenRef.current = isNewOpen;
  const isMobileRef = useRef(isMobile);
  isMobileRef.current = isMobile;

  const { isOnline } = usePwa();

  useVisibleViewport(isMobile);
  useBackToClose(isMobile && (isNewOpen || isAccountOpen || isResultOpen), () => {
    setIsNewOpen(false);
    setIsAccountOpen(false);
    setIsResultOpen(false);
  });

  const activeIdentity: OrganizationIdentity =
    identities.find((i) => i.id === activeIdentityId) ||
    identities[0] ||
    { ...DEFAULT_IDENTITY, name: organization?.name || DEFAULT_IDENTITY.name };

  /** Resolves to false when it could not be saved. */
  const persist = (action: Promise<void>, message: string): Promise<boolean> =>
    action.then(
      () => true,
      (err) => {
        console.error(message, err);
        setError(`${message} Revisá tu conexión e intentá nuevamente.`);
        return false;
      }
    );

  // On desktop the result is below the form, out of sight on most screens.
  const desktopResultRef = useRef<HTMLDivElement>(null);
  const currentResultId = currentHistoryItem?.id;
  useEffect(() => {
    if (!currentResultId || !desktopResultRef.current) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    desktopResultRef.current.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  }, [currentResultId]);

  const showResult = (result: GeneratedNewsResult) => {
    // On a phone, closing the "new publication" sheet means moving on: the result waits in the inbox instead of
    // replacing whatever the user opened meanwhile.
    if (isMobileRef.current && !isNewOpenRef.current) return;
    setCurrentArticle(result.article);
    setCurrentPosts(result.posts);
    setCurrentHistoryItem(result);
    setIsNewOpen(false);
    setIsResultOpen(true);
  };

  const handleProcessUrl = async (url: string) => {
    if (!user) return;

    try {
      setIsLoading(true);
      setError(null);

      // Step 1: Extract news article (Free)
      setLoadingStep(`1/2. Obteniendo noticia y extrayendo contenido con perfil de ${activeIdentity.name}...`);
      const extractRes = await authFetch('/api/extract', {
        method: 'POST',
        body: JSON.stringify({ url }),
      });

      if (!extractRes.ok) {
        const errData = await extractRes.json();
        throw new Error(errData.error || 'Error al extraer la noticia desde la URL.');
      }

      const extractedArticle: NewsArticleData = await extractRes.json();

      // Step 2: Send to Gemini AI Editorial Model
      setLoadingStep(`2/2. Editor IA aplicando ADN Editorial y Visual (${activeIdentity.editorial.tone}, ${activeIdentity.editorial.emojiUsage})...`);
      const idempotencyKey = crypto.randomUUID();
      const genRes = await authFetch('/api/generate-posts', {
        method: 'POST',
        headers: { 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify({
          article: extractedArticle,
          identity: activeIdentity,
        }),
      });

      if (!genRes.ok) {
        const errData = await genRes.json();
        throw new Error(errData.error || 'Error al generar contenidos con el editor IA.');
      }

      const postsOutput: SocialPostsOutput = await genRes.json();

      const newResult: GeneratedNewsResult = {
        id: `news-${Date.now()}`,
        createdAt: new Date().toISOString(),
        article: extractedArticle,
        posts: postsOutput,
        branding: {
          name: activeIdentity.name,
          accentColor: activeIdentity.visual.primaryColor,
          themeStyle: 'dark',
        },
      };

      showResult(newResult);
      persist(workspace.addHistoryItem(newResult, true), 'No se pudo guardar la noticia en el historial del medio.');
    } catch (err: any) {
      console.error('Processing error:', err);
      setError(requestErrorMessage(err, 'Ocurrió un error inesperado durante la generación.', navigator.onLine));
    } finally {
      setIsLoading(false);
      setLoadingStep('');
    }
  };

  const handleProcessText = async (text: string, title?: string, importType: 'text' | 'document' | 'image' = 'text') => {
    if (!user) return;

    try {
      setIsLoading(true);
      setError(null);

      setLoadingStep(`1/2. Procesando ${importType === 'document' ? 'documento' : importType === 'image' ? 'imagen/flyer' : 'comunicado'} con perfil de ${activeIdentity.name}...`);
      const extractRes = await authFetch('/api/extract', {
        method: 'POST',
        body: JSON.stringify({ rawText: text, title, importType }),
      });

      if (!extractRes.ok) {
        const errData = await extractRes.json();
        throw new Error(errData.error || 'Error al procesar el texto ingresado.');
      }

      const extractedArticle: NewsArticleData = await extractRes.json();

      setLoadingStep(`2/2. Generando publicaciones adaptadas a la identidad de ${activeIdentity.name}...`);
      const idempotencyKey = crypto.randomUUID();
      const genRes = await authFetch('/api/generate-posts', {
        method: 'POST',
        headers: { 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify({
          article: extractedArticle,
          identity: activeIdentity,
        }),
      });

      if (!genRes.ok) {
        const errData = await genRes.json();
        throw new Error(errData.error || 'Error al generar contenidos con el editor IA.');
      }

      const postsOutput: SocialPostsOutput = await genRes.json();

      const newResult: GeneratedNewsResult = {
        id: `news-${Date.now()}`,
        createdAt: new Date().toISOString(),
        article: extractedArticle,
        posts: postsOutput,
        branding: {
          name: activeIdentity.name,
          accentColor: activeIdentity.visual.primaryColor,
          themeStyle: 'dark',
        },
      };

      showResult(newResult);
      persist(workspace.addHistoryItem(newResult), 'No se pudo guardar la noticia en el historial del medio.');
    } catch (err: any) {
      console.error('Processing text error:', err);
      setError(requestErrorMessage(err, 'Ocurrió un error inesperado durante el procesamiento.', navigator.onLine));
    } finally {
      setIsLoading(false);
      setLoadingStep('');
    }
  };

  const handleSelectSample = (sample: SampleNewsItem) => {
    handleProcessUrl(sample.url);
  };

  const handleOpenPublication = (item: GeneratedNewsResult) => {
    // Reopening the current one keeps its unsaved card and text edits.
    if (item.id !== currentHistoryItem?.id) handleSelectHistoryItem(item);
    setError(null);
    setIsResultOpen(true);
  };

  const handleSetPublished = (id: string, published: boolean) => {
    persist(workspace.setPublished(id, published), 'No se pudo cambiar el estado de la publicación.');
  };

  const handleSelectHistoryItem = (item: GeneratedNewsResult) => {
    setCurrentArticle(item.article);
    setCurrentPosts(item.posts);
    setCurrentHistoryItem(item);
    setActiveView('generator');
  };

  // Long captions are generated only when the user asks for them; they do not consume a publication.
  const handleRequestLongCaptions = async (): Promise<LongCaptionsResult> => {
    if (!currentArticle) throw new Error('No hay una noticia cargada.');
    const historyItem = currentHistoryItem;
    const res = await authFetch('/api/generate-caption-long', {
      method: 'POST',
      headers: { 'Idempotency-Key': crypto.randomUUID() },
      body: JSON.stringify({ article: currentArticle, identity: activeIdentity }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'No se pudo generar la versión larga. Intentá nuevamente.');
    }
    const instagramLong = data?.instagram?.long;
    const facebookLong = data?.facebook?.long;
    if (typeof instagramLong !== 'string' || typeof facebookLong !== 'string') {
      throw new Error('No se pudo generar la versión larga. Intentá nuevamente.');
    }
    const result: LongCaptionsResult = { instagram: { long: instagramLong }, facebook: { long: facebookLong } };

    // Save the long texts into the history entry they were generated for, writing only those fields so a
    // concurrent change to the entry is kept.
    if (historyItem?.posts.captionLengths) {
      setCurrentHistoryItem((current) =>
        current?.id === historyItem.id ? { ...current, posts: mergeLongCaptions(current.posts, result) } : current
      );
      persist(
        workspace.saveLongCaptions(historyItem.id, historyItem.posts, result),
        'No se pudo guardar la versión larga en el historial del medio.'
      );
    }
    return result;
  };

  const handleClearHistory = () => {
    persist(workspace.clearHistory(), 'No se pudo vaciar el historial.');
  };

  const handleCardExported = async (cardPng: string, hasOwnPhoto: boolean) => {
    const id = currentHistoryItem?.id;
    if (!id || !shouldStoreThumbnail({ hasOwnPhoto, current: history.find((item) => item.id === id)?.thumbnail })) return;
    try {
      await workspace.saveThumbnail(id, await createCardThumbnail(cardPng));
    } catch (err) {
      // The image was already delivered: a missing thumbnail is not worth an error on screen.
      console.warn('Could not save the thumbnail:', err);
    }
  };

  const handleDeleteHistoryItem = (id: string) => {
    persist(workspace.deleteHistoryItem(id), 'No se pudo eliminar la noticia del historial.');
  };

  const handleSelectIdentity = (id: string) => {
    persist(workspace.setActiveIdentityId(id), 'No se pudo cambiar la identidad activa.');
  };

  const handleCreateIdentity = (newIdentity: OrganizationIdentity) => {
    persist(
      workspace.saveIdentity(newIdentity).then(() => workspace.setActiveIdentityId(newIdentity.id)),
      'No se pudo guardar la nueva identidad.'
    );
  };

  const handleUpdateIdentity = (updated: OrganizationIdentity) =>
    persist(workspace.saveIdentity(updated), 'No se pudo guardar la identidad.');

  const handleDeleteIdentity = (id: string) => {
    if (identities.length <= 1) return;
    const remaining = identities.filter((i) => i.id !== id);
    persist(
      (activeIdentityId === id ? workspace.setActiveIdentityId(remaining[0].id) : Promise.resolve()).then(() =>
        workspace.deleteIdentity(id)
      ),
      'No se pudo eliminar la identidad.'
    );
  };

  const handleSaveBranding = (next: OutletBranding) => {
    persist(workspace.saveBranding(next), 'No se pudo guardar la marca del medio.');
  };

  const [hadSession] = useState(() => readFlag(HAD_SESSION_KEY));
  useEffect(() => {
    if (!isAuthLoading) writeFlag(HAD_SESSION_KEY, Boolean(user));
  }, [isAuthLoading, user]);

  const organizationName = organization?.name || activeIdentity.name;
  const isTeamManager = Boolean(user && organization?.managerUid && organization.managerUid === user.uid);
  // The history entry carries the live published mark; the open one is a copy from when it was loaded.
  const currentHistoryEntry = history.find((item) => item.id === currentHistoryItem?.id);
  const currentStatus = publicationStatus(currentHistoryEntry ?? {});
  const currentCardEdits = readCardEdits(currentHistoryEntry?.cardEdits);
  const currentCaptionEdits = readCaptionEdits(currentHistoryEntry?.captionEdits);

  const identityView = (
    <main className="animate-fade-in">
      <IdentitySection
        identities={identities}
        activeIdentityId={activeIdentityId}
        onSelectIdentity={handleSelectIdentity}
        onCreateIdentity={handleCreateIdentity}
        onUpdateIdentity={handleUpdateIdentity}
        onDeleteIdentity={handleDeleteIdentity}
      />
    </main>
  );

  if (!user && !(isAuthLoading && hadSession)) {
    return (
      <>
        {isAuthLoading ? <SplashScreen /> : <WelcomeScreen />}
        <UpdateNotice />
      </>
    );
  }

  return (
    <div className="app-shell min-h-screen text-brand-ink font-sans selection:bg-brand-primary selection:text-brand-ink flex flex-col justify-between">
      <div>
        {/* Main Sticky Header */}
        {!isMobile && (
          <Header
            branding={branding}
            activeIdentity={activeIdentity}
            activeView={activeView}
            onChangeView={setActiveView}
            onOpenBranding={() => setIsBrandingOpen(true)}
            onOpenHistory={() => setIsHistoryOpen(true)}
            onOpenIntegrations={() => setIsIntegrationsOpen(true)}
            onOpenAdmin={() => setIsAdminModalOpen(true)}
            onOpenTeam={() => setIsTeamOpen(true)}
            savedCount={history.length}
          />
        )}

        {!isMobile && !isOnline && (
          <p role="status" className="bg-brand-navy px-4 py-2.5 text-center text-sm text-white">
            Sin conexión. Podés seguir editando lo que tengas abierto; para generar y descargar hace falta internet.
          </p>
        )}

        <AdminWorkspaceBanner />
        <EmailVerificationBanner />

        {isMobile && (
          <>
            {activeView === 'identity' ? (
              <div className="pb-24">{identityView}</div>
            ) : (
              <PublicationsInbox
                organizationName={user && organization ? organizationName : ''}
                isReady={workspace.historyReady}
                isOnline={isOnline}
                publications={history}
                brandColor={activeIdentity.visual.primaryColor}
                generatingStep={isLoading ? loadingStep : null}
                error={isNewOpen ? null : error}
                onNew={() => setIsNewOpen(true)}
                onOpen={handleOpenPublication}
                onDelete={handleDeleteHistoryItem}
                onSetPublished={handleSetPublished}
              />
            )}
            <MobileTabBar
              activeView={activeView}
              onChangeView={setActiveView}
              isTeamManager={isTeamManager}
              onOpenTeam={() => setIsTeamOpen(true)}
              onOpenAccount={() => user && setIsAccountOpen(true)}
            />
            {user && currentArticle && currentPosts && (
              <PublicationDetail
                key={currentHistoryItem?.id}
                isOpen={isResultOpen}
                title={publicationTitle(currentHistoryEntry ?? { article: currentArticle, posts: currentPosts })}
                onClose={() => setIsResultOpen(false)}
                article={currentArticle}
                posts={currentPosts}
                branding={branding}
                activeIdentity={activeIdentity}
                status={currentStatus}
                onSetPublished={(published) => currentHistoryItem && handleSetPublished(currentHistoryItem.id, published)}
                onExported={handleCardExported}
                publicationId={currentHistoryItem?.id}
                hasStoredPhoto={Boolean(currentHistoryEntry?.hasPhoto)}
                photoStore={workspace.photoStore}
                cardEdits={currentCardEdits}
                captionEdits={currentCaptionEdits}
                onSaveCaptionEdits={workspace.saveCaptionEdits}
                onSaveCardEdits={workspace.saveCardEdits}
                onRequestLongCaptions={handleRequestLongCaptions}
              />
            )}
            <NewPublicationSheet
              isOpen={isNewOpen}
              onClose={() => setIsNewOpen(false)}
              onGenerateFromUrl={handleProcessUrl}
              onGenerateFromText={(text) => handleProcessText(text)}
              onSelectSample={handleSelectSample}
              isLoading={isLoading}
              loadingStep={loadingStep}
              error={error}
              isOnline={isOnline}
            />
            <AccountSheet
              isOpen={isAccountOpen}
              onClose={() => setIsAccountOpen(false)}
              email={user?.email ?? ''}
              organizationName={organizationName}
              onOpenBranding={() => setIsBrandingOpen(true)}
              onOpenTeam={isTeamManager ? () => setIsTeamOpen(true) : undefined}
              onOpenAdmin={isAdmin ? () => setIsAdminModalOpen(true) : undefined}
              onSignOut={() => void logout()}
            />
          </>
        )}

        {/* View 1: Generator Dashboard */}
        {!isMobile && activeView === 'generator' && (
          <main>
            <UrlForm
              onGenerate={handleProcessUrl}
              onGenerateFromText={handleProcessText}
              onSelectSample={handleSelectSample}
              isLoading={isLoading}
              loadingStep={loadingStep}
              error={error}
              activeIdentity={activeIdentity}
              onOpenIdentityModal={() => setActiveView('identity')}
            />

            {!(currentArticle && currentPosts) && (
              <RecentPublications publications={history} brandColor={activeIdentity.visual.primaryColor} onOpen={handleSelectHistoryItem} onOpenAll={() => setIsHistoryOpen(true)} onSetPublished={handleSetPublished} />
            )}

            {/* Results Display Area */}
            {currentArticle && currentPosts && (
              <div ref={desktopResultRef} className="mx-auto max-w-7xl scroll-mt-20 px-8 py-6 space-y-6 animate-fade-in 2xl:max-w-[110rem]">
                <div className="flex items-center justify-between border-b border-brand-navy/10 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-7 w-7 items-center justify-center rounded bg-emerald-50 text-emerald-600">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold text-brand-ink">Noticia procesada</h2>
                      <p className="text-xs text-brand-navy/60 font-normal">
                        Piezas generadas para <span className="text-brand-navy font-medium">{activeIdentity.name}</span>
                      </p>
                    </div>
                  </div>

                  <span className="rounded bg-brand-navy/5 border border-brand-navy/10 px-2.5 py-1 text-xs text-brand-navy/80 font-medium">
                    {activeIdentity.orgType || 'Medio'}
                  </span>
                </div>

                {/* The card first; on wide screens its texts go beside it, so everything is in view */}
                <div className="space-y-6 2xl:grid 2xl:grid-cols-[minmax(0,1fr)_27rem] 2xl:items-start 2xl:gap-6 2xl:space-y-0">
                  {/* Visual Social Media Card Previews (editor + manual social handoff) */}
                  <VisualCardPreview
                    posts={currentPosts}
                    article={currentArticle}
                    branding={branding}
                    activeIdentity={activeIdentity}
                    captions={shownCaptions}
                    isPublished={currentStatus === 'published'}
                    onSetPublished={(published) => currentHistoryItem && handleSetPublished(currentHistoryItem.id, published)}
                    onExported={handleCardExported}
                    publicationId={currentHistoryItem?.id}
                    hasStoredPhoto={Boolean(currentHistoryEntry?.hasPhoto)}
                    photoStore={workspace.photoStore}
                    cardEdits={currentCardEdits}
                    onSaveCardEdits={workspace.saveCardEdits}
                  />

                  <div className="result-texts space-y-6">
                    {/* Social Captions Tabs */}
                    <CaptionsTabs
                      posts={currentPosts}
                      callToAction={activeIdentity.editorial?.callToAction}
                      onRequestLongCaptions={handleRequestLongCaptions}
                      onCaptionsChange={setShownCaptions}
                      publicationId={currentHistoryItem?.id}
                      captionEdits={currentCaptionEdits}
                      onSaveCaptionEdits={workspace.saveCaptionEdits}
                    />

                    {/* Hashtags, Keywords & Article Metadata */}
                    <HashtagsAndMetadata posts={currentPosts} article={currentArticle} />
                  </div>
                </div>

                <ExtractedArticleCard article={currentArticle} />
              </div>
            )}
          </main>
        )}

        {/* View 2: Identity Training & Management Dashboard */}
        {!isMobile && activeView === 'identity' && identityView}

        {/* View 3: Official Social Media Accounts (Meta Graph API) — disabled for now:
            publishing is manual (download image + copy caption/hashtags). */}
      </div>

      {/* Footer */}
      {!isMobile && (
        <footer className="w-full border-t border-brand-navy/10 bg-brand-base py-4 text-center text-xs mt-12">
          <p className="font-brand text-sm text-brand-navy tracking-tight">
            © {new Date().getFullYear()} Titular Studio
          </p>
          <p className="font-editorial text-[11px] text-brand-navy/60 font-normal">
            Software editorial para redacciones y medios de comunicación
          </p>
        </footer>
      )}

      {/* Modals and Drawers */}
      <BrandingModal
        isOpen={isBrandingOpen}
        onClose={() => setIsBrandingOpen(false)}
        branding={branding}
        onSaveBranding={handleSaveBranding}
      />

      <HistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        history={history}
        onSelectResult={handleSelectHistoryItem}
        onClearHistory={handleClearHistory}
        onDeleteResult={handleDeleteHistoryItem}
        onSetPublished={handleSetPublished}
      />

      <IntegrationsModal
        isOpen={isIntegrationsOpen}
        onClose={() => setIsIntegrationsOpen(false)}
        onSelectSampleFeedUrl={(url) => {
          setActiveView('generator');
          handleProcessUrl(url);
        }}
      />

      <AdminNewsroomsPanel
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
        onOpenOrganization={() => setActiveView('identity')}
      />

      <TeamModal isOpen={isTeamOpen} onClose={() => setIsTeamOpen(false)} />

      <UpdateNotice />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <OrganizationProvider>
        <MainAppContent />
      </OrganizationProvider>
    </AuthProvider>
  );
}
