import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Download,
  Check,
  RefreshCw,
  Sparkles,
  RotateCcw,
  AlertCircle,
  Upload,
  CheckCircle2,
  Smartphone,
  Instagram,
  Facebook,
  Send,
  ChevronDown,
} from 'lucide-react';
import {
  SocialPostsOutput,
  NewsArticleData,
  OutletBranding,
  OrganizationIdentity,
} from '../types';
import {
  HERMES_OFFICIAL_TEMPLATES,
  HermesOfficialTemplate,
  HermesTemplateCustomization,
  HermesCardFormat,
  HERMES_CARD_FORMATS,
} from '../data/hermesOfficialTemplates';
import { brandStripFor } from '../utils/brandStrip';
import { HermesCardCanvas } from './HermesCardCanvas';
import { EDITOR_TABS, HermesUnifiedEditorControls } from './HermesUnifiedEditorControls';
import { useStoredEdits } from '../hooks/useStoredEdits';
import { PhotoStore, useCardPhoto } from '../hooks/useCardPhoto';
import { CardEdits } from '../utils/cardEdits';
import { DEFAULT_FRAMING } from '../utils/storedPhoto';
import { PlaceholderPhotoDialog } from './PlaceholderPhotoDialog';
import { ResetCardDialog } from './ResetCardDialog';
import { ScaledCard } from './mobile/ScaledCard';
import { PreparedImage, ShareSheet } from './mobile/ShareSheet';
import { StatusChip } from './mobile/StatusChip';
import { PublishedToggle } from './PublishedToggle';
import { buildCopyText } from '../utils/captionLengths';
import { isIos } from '../pwa/pwa';
import { exportCardToExactPng } from '../utils/imageExportHelper';

interface VisualCardPreviewProps {
  posts: SocialPostsOutput;
  article: NewsArticleData;
  branding: OutletBranding;
  activeIdentity?: OrganizationIdentity;
  /** Phone layout: the card fills the screen, tools open below it and publishing uses a bottom sheet. */
  layout?: 'desktop' | 'mobile';
  /** Mobile only: whether the card pane is the visible one. The action bar is shown on every pane. */
  isActive?: boolean;
  /** Mobile only: brings the card pane to the front; a hidden card cannot be exported. */
  onRequestActive?: () => void;
  /** Mobile only: false while the user is back in the inbox. */
  isScreenOpen?: boolean;
  /** Text shown for each network, edits included; without it the generated captions are used. */
  captions?: Record<'instagram' | 'facebook', string> | null;
  isPublished?: boolean;
  onSetPublished?: (published: boolean) => void;
  /** Called with every exported image, for the thumbnail of the publication. */
  onExported?: (cardPng: string, hasOwnPhoto: boolean) => void;
  /** History entry of the article; its photo is stored under this id. */
  publicationId?: string;
  hasStoredPhoto?: boolean;
  photoStore?: PhotoStore;
  /** Changes already stored with the publication. */
  cardEdits?: CardEdits;
  onSaveCardEdits?: (publicationId: string, changes: CardEdits | null) => Promise<void>;
}

/** Tools in the order they are used on a phone; the rest of the labels come from the editor tabs. */
const MOBILE_TOOL_ORDER = ['content', 'templates', 'image', 'colors', 'strip', 'format', 'typography', 'logo', 'composition'];
const MOBILE_TOOLS = MOBILE_TOOL_ORDER.map((id) => EDITOR_TABS.find((tab) => tab.id === id)!);

const nextPaint = () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));

export const VisualCardPreview: React.FC<VisualCardPreviewProps> = ({
  posts,
  article,
  branding,
  activeIdentity,
  layout = 'desktop',
  isActive = true,
  onRequestActive,
  isScreenOpen = true,
  captions,
  isPublished = false,
  onSetPublished,
  onExported,
  publicationId,
  hasStoredPhoto = false,
  photoStore,
  cardEdits = {},
  onSaveCardEdits,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);

  // 1. CARD: the edits stored with the publication, over the generated texts and the template of the outlet
  const { edits, change: changeCard, reset: resetCard } = useStoredEdits<CardEdits>({
    source: article,
    publicationId,
    stored: cardEdits,
    save: onSaveCardEdits,
    onError: () => setFallbackNotice('No se pudieron guardar los cambios de la placa. Si cerrás la publicación, se pierden.'),
  });
  const [isConfirmingReset, setIsConfirmingReset] = useState(false);
  const resetCardButton = Object.keys(edits).length > 0 && (
    <button
      type="button"
      onClick={() => setIsConfirmingReset(true)}
      className="min-h-11 cursor-pointer text-sm font-semibold text-brand-navy underline underline-offset-4"
    >
      Volver a la placa original
    </button>
  );
  const outletCustomization = useMemo<HermesTemplateCustomization>(() => {
    if (activeIdentity?.activeOfficialTemplateId && activeIdentity.activeOfficialTemplateCustomization) {
      return activeIdentity.activeOfficialTemplateCustomization;
    }
    const { defaultCustomization } = HERMES_OFFICIAL_TEMPLATES[0];
    return {
      ...defaultCustomization,
      primaryColor: activeIdentity?.visual?.primaryColor || branding.primaryColor || defaultCustomization.primaryColor,
      secondaryColor: activeIdentity?.visual?.secondaryColor || defaultCustomization.secondaryColor,
    };
  }, [activeIdentity, branding.primaryColor]);
  const customization = edits.customization ?? outletCustomization;
  const selectedTemplateId = edits.templateId ?? activeIdentity?.activeOfficialTemplateId ?? 'hermes-editorial';

  // 2. FORMAT (Instagram Feed 4:5 by default, Story 9:16, FB Feed 4:5, Square 1:1)
  const selectedFormat: HermesCardFormat = edits.format ?? 'instagram-feed';
  const currentFormatConfig = HERMES_CARD_FORMATS.find((f) => f.id === selectedFormat) || HERMES_CARD_FORMATS[0];

  // Active Control Tab in Sidebar
  const [activeControlTab, setActiveControlTab] = useState<string>('content');

  // 3. EDITABLE TEXTS
  const customHeadline = edits.headline ?? (posts.feed?.headline || article.title || 'Titular de la Noticia');
  const customSubtitle = edits.subtitle ?? (posts.feed?.subtitle || article.subtitle || '');
  const customCategory = edits.category ?? (posts.feed?.category || article.category || 'ACTUALIDAD');

  // 4. IMAGE & LOGO STATE
  const cardPhoto = useCardPhoto({
    article,
    publicationId,
    hasStoredPhoto,
    store: photoStore,
    onError: (message) => setFallbackNotice(message),
  });
  const { photo: customBgImageUrl, isLoading: isPhotoLoading, upload: handleCustomBgUpload, remove: handleRemovePhoto } = cardPhoto;
  const { zoom: imageZoom, offsetX: imageOffsetX, offsetY: imageOffsetY } = cardPhoto.framing;

  // Handle Logo Upload
  const [customLogoUrl, setCustomLogoUrl] = useState<string>(
    activeIdentity?.logoUrl || branding.logoUrl || ''
  );

  const handleCustomLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result) {
          setCustomLogoUrl(reader.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Handle template selection in generator
  const handleSelectTemplate = (template: HermesOfficialTemplate) => {
    // The one saved for this template in the identity or, without it, its defaults with the outlet colors
    const customization = activeIdentity?.templateCustomizations?.[template.id] ?? {
      ...template.defaultCustomization,
      primaryColor: activeIdentity?.visual?.primaryColor || branding.primaryColor || template.defaultCustomization.primaryColor,
      secondaryColor: activeIdentity?.visual?.secondaryColor || template.defaultCustomization.secondaryColor,
    };
    changeCard({ templateId: template.id, customization });
  };

  // The switch of the brand strip on this card; unset, the identity decides
  const strip = brandStripFor(activeIdentity, edits.showStrip);

  // 6. DOWNLOAD / EXPORT PNG LOGIC AT EXACT SELECTED RESOLUTION
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);

  const cardFileName = () => {
    const mediaNameClean = (activeIdentity?.name || branding.name || 'Noticia').replace(/\s+/g, '-');
    const formatTag = currentFormatConfig.shortName.replace(/\s+/g, '-');
    return `Titular-${mediaNameClean}-${formatTag}-${Date.now()}.png`;
  };

  const downloadImage = (dataUrl: string) => {
    const link = document.createElement('a');
    link.download = cardFileName();
    link.href = dataUrl;
    link.click();
  };

  const handleDownloadPNG = async () => {
    if (!cardRef.current) return;
    setIsDownloading(true);
    setFallbackNotice(null);

    try {
      const dataUrl = await exportCurrentCard();

      if (!dataUrl) {
        setFallbackNotice(
          navigator.onLine
            ? 'Hubo un inconveniente al exportar la imagen. Intenta nuevamente.'
            : 'Sin conexión: vas a poder descargar la imagen cuando vuelva internet.'
        );
        return;
      }

      downloadImage(dataUrl);

      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 2500);
      setFallbackNotice(null);
    } catch (err: any) {
      console.error('Error generating card image:', err);
      setFallbackNotice('Hubo un inconveniente al exportar la imagen. Intenta nuevamente.');
    } finally {
      setIsDownloading(false);
    }
  };

  // Export the currently rendered card at its exact format resolution. Shared by the
  // download button, the social handoff and the direct publish modal.
  const exportCurrentCard = async (): Promise<string | null> => {
    // Without connection the photo and the fonts cannot be embedded, and the image would come out incomplete.
    if (!cardRef.current || !navigator.onLine) return null;

    try {
      const cardPng = await exportCardToExactPng({
        cardElement: cardRef.current,
        targetWidth: currentFormatConfig.width,
        targetHeight: currentFormatConfig.height,
      });
      onExported?.(cardPng, !usesPlaceholderPhoto);
      return cardPng;
    } catch (err: any) {
      console.error('Error exporting current card:', err);
      return null;
    }
  };

  // ============================================================
  // SOCIAL HANDOFF (Instagram / Facebook)
  // Desktop: download PNG + copy caption + open the platform.
  // Mobile: native share sheet with the file pre-attached when available.
  // ============================================================
  const [handoffBusy, setHandoffBusy] = useState<'instagram' | 'facebook' | null>(null);
  const [handoffStatus, setHandoffStatus] = useState<
    { platform: 'instagram' | 'facebook'; shared: boolean; imageOk: boolean; captionOk: boolean } | null
  >(null);
  const [handoffWarning, setHandoffWarning] = useState<string | null>(null);
  const [showPublishMenu, setShowPublishMenu] = useState(false);

  const formatLabel =
    selectedFormat === 'instagram-story'
      ? 'Story 9:16'
      : selectedFormat === 'facebook-feed'
        ? 'Feed FB 4:5'
        : selectedFormat === 'square-post'
          ? 'Cuadrado 1:1'
          : 'Feed IG 4:5';

  const isMobileDevice = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');

  const handleHandoff = async (platform: 'instagram' | 'facebook') => {
    setHandoffBusy(platform);
    setHandoffWarning(null);
    setHandoffStatus(null);

    const baseCaption =
      captions?.[platform] ||
      (platform === 'instagram' ? posts.instagram?.caption : posts.facebook?.caption) ||
      posts.feed?.headline ||
      article.title ||
      '';
    // The editorial CTA must always close the caption (skip when the AI already appended it).
    const ctaText = activeIdentity?.editorial?.callToAction?.trim();
    const caption = ctaText && !baseCaption.includes(ctaText) ? `${baseCaption}\n\n${ctaText}` : baseCaption;

    const formatTag = currentFormatConfig.shortName.replace(/\s+/g, '-');
    let imageOk = false;
    let captionOk = false;
    let shared = false;

    try {
      const dataUrl = await exportCurrentCard();

      // Mobile: try the native share sheet so the composer opens with the image attached.
      if (dataUrl && isMobileDevice() && typeof navigator.canShare === 'function') {
        try {
          const blob = await (await fetch(dataUrl)).blob();
          const file = new File([blob], `Titular-${platform}-${formatTag}.png`, { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], text: caption });
            imageOk = true;
            captionOk = true;
            shared = true;
          }
        } catch (shareErr: any) {
          if (shareErr?.name === 'AbortError') {
            setHandoffBusy(null);
            return; // user closed the share sheet; nothing else to do
          }
          console.warn('[Handoff] Web Share failed, falling back to download:', shareErr);
        }
      }

      // Desktop fallback: download + caption to clipboard + open the platform.
      if (!shared && dataUrl) {
        const link = document.createElement('a');
        link.download = `Titular-${platform}-${formatTag}-${Date.now()}.png`;
        link.href = dataUrl;
        link.click();
        imageOk = true;
      }

      if (!shared && caption) {
        try {
          await navigator.clipboard.writeText(caption);
          captionOk = true;
        } catch (err) {
          console.warn('[Handoff] Clipboard write failed:', err);
        }
      }

      if (!shared) {
        const targetUrl =
          platform === 'instagram'
            ? isMobileDevice() && selectedFormat === 'instagram-story'
              ? 'instagram://story-camera'
              : 'https://www.instagram.com/'
            : 'https://www.facebook.com/';
        window.open(targetUrl, '_blank', 'noopener,noreferrer');
      }

      setHandoffStatus({ platform, shared, imageOk, captionOk });
      if (!shared && (!imageOk || !captionOk)) {
        setHandoffWarning(
          !imageOk && !captionOk
            ? 'No se pudo exportar la imagen ni copiar el caption. Usá el botón "Descargar PNG" y copiá el texto manualmente.'
            : !imageOk
              ? 'El caption fue copiado, pero la imagen no se pudo exportar. Usá el botón "Descargar PNG".'
              : 'La imagen fue descargada, pero el caption no se pudo copiar. Cópialo desde la pestaña de la red.'
        );
      }
    } catch (err: any) {
      console.error('[Handoff] Unexpected error:', err);
      setHandoffWarning('Hubo un inconveniente preparando la publicación. Intenta nuevamente.');
    } finally {
      setHandoffBusy(null);
    }
  };

  // Media info
  const mediaName = activeIdentity?.name || branding.name || 'TITULAR';
  const mediaLogo = customLogoUrl || activeIdentity?.logoUrl || branding.logoUrl || '';
  const mediaWebsite = activeIdentity?.websiteUrl
    ? activeIdentity.websiteUrl.toUpperCase().replace(/^HTTPS?:\/\//, '').replace(/^WWW\./, '')
    : `${mediaName.toUpperCase().replace(/\s+/g, '')}.COM`;

  // Notes pasted as text come with a stock photo; notes from a link come without one.
  const usesPlaceholderPhoto = !customBgImageUrl && (!article.mainImage || article.importSourceType === 'text');

  // Before the card leaves the app with the sample photo, the user confirms it once per article.
  const [actionWaitingForPhoto, setActionWaitingForPhoto] = useState<(() => void) | null>(null);
  const [acceptsPlaceholder, setAcceptsPlaceholder] = useState(false);
  useEffect(() => {
    setActionWaitingForPhoto(null);
    setAcceptsPlaceholder(false);
  }, [article]);
  const withPhotoCheck = (action: () => void) => () => {
    if (usesPlaceholderPhoto && !acceptsPlaceholder) setActionWaitingForPhoto(() => action);
    else action();
  };
  const resetCardDialog = (
    <ResetCardDialog
      isOpen={isConfirmingReset}
      onClose={() => setIsConfirmingReset(false)}
      onConfirm={() => {
        setIsConfirmingReset(false);
        resetCard();
      }}
    />
  );
  const placeholderPhotoDialog = (
    <PlaceholderPhotoDialog
      isOpen={actionWaitingForPhoto !== null}
      onClose={() => setActionWaitingForPhoto(null)}
      onUpload={(e) => {
        if (e.target.files?.length) setActionWaitingForPhoto(null);
        handleCustomBgUpload(e);
      }}
      onUseAnyway={() => {
        setAcceptsPlaceholder(true);
        setActionWaitingForPhoto(null);
        actionWaitingForPhoto?.();
      }}
    />
  );

  const effectiveBgImage =
    customBgImageUrl ||
    article.mainImage ||
    'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=1200&q=80';

  // ============================================================
  // MOBILE LAYOUT
  // ============================================================
  const [openTool, setOpenTool] = useState<string | null>(null);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [preparedImage, setPreparedImage] = useState<PreparedImage>({ status: 'preparing' });

  useEffect(() => {
    if (!isScreenOpen) setIsShareOpen(false);
  }, [isScreenOpen]);

  const prepareImage = async () => {
    setPreparedImage({ status: 'preparing' });
    await nextPaint();
    const dataUrl = await exportCurrentCard();
    if (!dataUrl) {
      setPreparedImage({ status: 'failed' });
      return;
    }
    const blob = await (await fetch(dataUrl)).blob();
    setPreparedImage({ status: 'ready', dataUrl, file: new File([blob], cardFileName(), { type: 'image/png' }) });
  };

  const handleOpenShare = () => {
    onRequestActive?.();
    setOpenTool(null);
    setIsShareOpen(true);
    void prepareImage();
  };

  const handleMobileDownload = async () => {
    // iPhone saves images from its share menu, which needs the image ready before the tap.
    if (isIos()) {
      handleOpenShare();
      return;
    }
    onRequestActive?.();
    await nextPaint();
    await handleDownloadPNG();
  };

  const cardCanvas = (
    <HermesCardCanvas
      containerRef={cardRef}
      customization={customization}
      headline={customHeadline}
      subtitle={customSubtitle}
      category={customCategory}
      imageUrl={effectiveBgImage}
      logoUrl={mediaLogo}
      mediaName={mediaName}
      websiteText={mediaWebsite}
      socialSource={activeIdentity}
      strip={strip}
      imageZoom={imageZoom}
      imageOffsetX={imageOffsetX}
      imageOffsetY={imageOffsetY}
      onChangeImageOffset={(x, y) => {
        cardPhoto.changeFraming({ offsetX: x, offsetY: y });
      }}
      format={selectedFormat}
    />
  );

  const renderControls = (controlTab: string, onlyActivePanel: boolean) => (
    <HermesUnifiedEditorControls
      onlyActivePanel={onlyActivePanel}
      customization={customization}
      onChangeCustomization={(next) => changeCard({ templateId: selectedTemplateId, customization: next })}
      selectedTemplateId={selectedTemplateId}
      onSelectTemplate={handleSelectTemplate}
      selectedFormat={selectedFormat}
      onChangeFormat={(format) => changeCard({ format })}
      headline={customHeadline}
      onChangeHeadline={(headline) => changeCard({ headline })}
      subtitle={customSubtitle}
      onChangeSubtitle={(subtitle) => changeCard({ subtitle })}
      category={customCategory}
      onChangeCategory={(category) => changeCard({ category })}
      imageZoom={imageZoom}
      onChangeImageZoom={(zoom) => cardPhoto.changeFraming({ zoom })}
      imageOffsetX={imageOffsetX}
      onChangeImageOffsetX={(offsetX) => cardPhoto.changeFraming({ offsetX })}
      imageOffsetY={imageOffsetY}
      onChangeImageOffsetY={(offsetY) => cardPhoto.changeFraming({ offsetY })}
      onResetImageTransform={() => cardPhoto.changeFraming(DEFAULT_FRAMING)}
      onUploadImage={handleCustomBgUpload}
      onUploadLogo={handleCustomLogoUpload}
      activeControlTab={controlTab}
      onChangeControlTab={setActiveControlTab}
      isIdentityMode={false}
      socialSource={activeIdentity}
      stripSwitch={{ hasStrip: Boolean(activeIdentity?.brandStrip), checked: strip !== null, onChange: (showStrip) => changeCard({ showStrip }) }}
    />
  );

  if (layout === 'mobile') {
    const shareText = (platform: 'instagram' | 'facebook') =>
      buildCopyText(
        captions?.[platform] || posts[platform]?.caption || posts.feed?.headline || article.title || '',
        activeIdentity?.editorial?.callToAction,
        posts.hashtags
      );
    const openToolLabel = MOBILE_TOOLS.find((tool) => tool.id === openTool)?.label;

    return (
      <>
        <section hidden={!isActive} aria-label="Placa" className="flex min-h-0 flex-1 flex-col">
          {(handoffWarning || fallbackNotice) && (
            <p role="alert" className="mx-4 mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
              {handoffWarning || fallbackNotice}
            </p>
          )}
          {handoffStatus && !handoffWarning && (
            <p role="status" className="mx-4 mt-3 rounded-xl bg-brand-primary-soft p-3 text-sm text-brand-ink">
              {handoffStatus.shared
                ? 'La imagen se compartió con la app que elegiste.'
                : 'Imagen descargada y texto copiado: adjuntá la imagen y pegá el texto.'}
            </p>
          )}
          <div className="flex min-h-0 flex-1 flex-col p-3">
            <ScaledCard ratio={currentFormatConfig.height / currentFormatConfig.width} canEnlarge>{cardCanvas}</ScaledCard>
          </div>
          {isPhotoLoading && (
            <p role="status" className="mx-3 mb-3 flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-brand-primary-soft px-4 text-sm text-brand-ink">
              <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" /> Cargando la foto…
            </p>
          )}
          {usesPlaceholderPhoto && !isPhotoLoading && !openTool && (
            <label className="mx-3 mb-3 flex min-h-12 shrink-0 cursor-pointer items-center justify-between gap-3 rounded-xl bg-brand-primary-soft px-4 text-sm text-brand-ink focus-within:outline-2 focus-within:outline-brand-primary">
              La foto es de ejemplo
              <span className="flex items-center gap-2 font-bold">
                <Upload className="h-4 w-4" /> Subir la de la nota
              </span>
              <input type="file" accept="image/*" onChange={handleCustomBgUpload} className="sr-only" />
            </label>
          )}

          <div
            role="toolbar"
            aria-label="Herramientas de la placa"
            className="no-scrollbar flex shrink-0 gap-1 overflow-x-auto border-t border-brand-navy/15 bg-white px-2 py-1.5"
          >
            {MOBILE_TOOLS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={openTool === id}
                onClick={() => setOpenTool((current) => (current === id ? null : id))}
                className={`flex h-14 min-w-[4.75rem] shrink-0 cursor-pointer flex-col items-center justify-center gap-1 whitespace-nowrap rounded-xl px-2 text-xs ${
                  openTool === id ? 'bg-brand-primary font-bold text-brand-ink' : 'font-medium text-brand-navy'
                }`}
              >
                <Icon className="h-5 w-5" />
                {label}
              </button>
            ))}
          </div>

          {openTool && (
            <div className="flex h-[42%] shrink-0 flex-col border-t border-brand-navy/15 bg-white">
              <div className="flex items-center justify-between gap-2 pl-4 pr-2">
                <h2 className="text-base text-brand-ink">{openToolLabel}</h2>
                <div className="flex items-center">
                  {openTool === 'image' && customBgImageUrl && (
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="h-11 cursor-pointer px-2 text-sm font-semibold text-brand-navy underline underline-offset-4"
                    >
                      Quitar imagen subida
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setOpenTool(null)}
                    className="h-11 cursor-pointer px-3 text-base font-bold text-brand-ink underline decoration-brand-primary decoration-2 underline-offset-4"
                  >
                    Listo
                  </button>
                </div>
              </div>
              <div className="touch-targets safe-bottom min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-1">
                {renderControls(openTool, true)}
                {(openTool === 'content' || openTool === 'templates') && resetCardButton}
              </div>
            </div>
          )}
        </section>

        {!(isActive && openTool) && (
          <div className="action-bar order-last flex shrink-0 gap-2 border-t border-brand-navy/15 bg-white px-4 pt-3">
            <button
              type="button"
              onClick={withPhotoCheck(handleMobileDownload)}
              disabled={isDownloading || isPhotoLoading}
              className="flex h-13 cursor-pointer items-center justify-center gap-2 rounded-xl border border-brand-navy/20 px-4 text-base font-semibold text-brand-ink disabled:opacity-50"
            >
              {isDownloading ? (
                <RefreshCw className="h-5 w-5 animate-spin" />
              ) : downloadSuccess ? (
                <Check className="h-5 w-5 text-emerald-700" />
              ) : (
                <Download className="h-5 w-5" />
              )}
              {downloadSuccess ? 'Descargada' : 'Descargar'}
            </button>
            <button
              type="button"
              onClick={withPhotoCheck(handleOpenShare)}
              disabled={isDownloading || isPhotoLoading}
              className="flex h-13 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-primary text-base font-bold text-brand-ink disabled:opacity-50"
            >
              <Send className="h-5 w-5" />
              Publicar
            </button>
          </div>
        )}

        {placeholderPhotoDialog}
        {resetCardDialog}
        <ShareSheet
          isOpen={isShareOpen && isScreenOpen}
          onClose={() => setIsShareOpen(false)}
          image={preparedImage}
          onRetryImage={() => void prepareImage()}
          onDownload={() => preparedImage.status === 'ready' && downloadImage(preparedImage.dataUrl)}
          texts={{ instagram: shareText('instagram'), facebook: shareText('facebook') }}
          onHandoff={(platform) => {
            setIsShareOpen(false);
            void handleHandoff(platform);
          }}
          isPublished={isPublished}
          onSetPublished={(published) => onSetPublished?.(published)}
        />
      </>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl rounded-xl border border-brand-navy/15 bg-white p-4 sm:p-6 shadow-card space-y-6 text-brand-ink">
      {placeholderPhotoDialog}
      {resetCardDialog}
      {/* 1. TOP TOOLBAR & EXPORT BUTTON */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-navy/15 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-extrabold text-brand-ink flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-brand-primary-deep" />
              Editor Visual de la Publicación
            </h3>
          </div>
          <p className="text-xs text-brand-navy/80 mt-1 font-normal">
            Ajusta textos, encuadre de imagen, colores y composición. Formatos reales para Instagram y Facebook.
          </p>
        </div>

        <div className="relative flex flex-wrap items-center gap-2">
          {onSetPublished && (
            <>
              <StatusChip status={isPublished ? 'published' : 'ready'} />
              <PublishedToggle isPublished={isPublished} onChange={onSetPublished} />
            </>
          )}
          {/* Single entry point for publishing: menu with the destinations */}
          <button
            onClick={showPublishMenu ? () => setShowPublishMenu(false) : withPhotoCheck(() => setShowPublishMenu(true))}
            disabled={handoffBusy !== null || isPhotoLoading}
            className="flex items-center gap-2 rounded-lg bg-brand-primary px-5 py-2.5 text-xs font-bold text-brand-ink shadow-none hover:bg-brand-primary-hover transition-all disabled:opacity-50 cursor-pointer"
          >
            {handoffBusy ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            <span>{handoffBusy ? 'Preparando…' : 'Publicar'}</span>
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showPublishMenu ? 'rotate-180' : ''}`} />
          </button>

          <button
            onClick={withPhotoCheck(handleDownloadPNG)}
            disabled={isDownloading || isPhotoLoading}
            title={`Descargar PNG (${currentFormatConfig.width}x${currentFormatConfig.height})`}
            className="flex items-center justify-center rounded-lg border border-brand-navy/20 bg-white p-2.5 text-brand-navy hover:bg-brand-navy/5 transition-all disabled:opacity-50 cursor-pointer"
          >
            {isDownloading ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : downloadSuccess ? (
              <Check className="h-4 w-4 text-emerald-600" />
            ) : (
              <Download className="h-4 w-4" />
            )}
          </button>

          {showPublishMenu && (
            <>
              {/* Click-away layer */}
              <div className="fixed inset-0 z-30" onClick={() => setShowPublishMenu(false)} />

              <div className="absolute right-0 top-full z-40 mt-2 w-72 rounded-xl border border-brand-navy/15 bg-white p-2 shadow-xl sm:w-80">
                <div className="flex items-center justify-between px-2 pb-2 pt-1">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-brand-navy/50">
                    ¿Dónde publicás?
                  </span>
                  <span className="rounded bg-brand-navy/5 px-2 py-0.5 text-[10px] font-semibold text-brand-navy/70">
                    {formatLabel}
                  </span>
                </div>

                <button
                  onClick={() => {
                    setShowPublishMenu(false);
                    handleHandoff('instagram');
                  }}
                  disabled={handoffBusy !== null}
                  className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left transition-colors hover:bg-fuchsia-50 disabled:opacity-50 cursor-pointer"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-fuchsia-50 text-fuchsia-600">
                    <Instagram className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-brand-ink">Instagram</span>
                    <span className="block text-[11px] text-brand-navy/60">
                      Descarga la imagen y abre Instagram con el texto copiado
                    </span>
                  </span>
                  {handoffBusy === 'instagram' && (
                    <RefreshCw className="ml-auto h-3.5 w-3.5 shrink-0 animate-spin text-brand-navy/50" />
                  )}
                </button>

                <button
                  onClick={() => {
                    setShowPublishMenu(false);
                    handleHandoff('facebook');
                  }}
                  disabled={handoffBusy !== null}
                  className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left transition-colors hover:bg-blue-50 disabled:opacity-50 cursor-pointer"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                    <Facebook className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-brand-ink">Facebook</span>
                    <span className="block text-[11px] text-brand-navy/60">
                      Descarga la imagen y abre Facebook con el texto copiado
                    </span>
                  </span>
                  {handoffBusy === 'facebook' && (
                    <RefreshCw className="ml-auto h-3.5 w-3.5 shrink-0 animate-spin text-brand-navy/50" />
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Handoff result feedback */}
      {handoffStatus && !handoffWarning && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          {handoffStatus.shared ? (
            <>
              <strong>{handoffStatus.platform === 'instagram' ? 'Instagram' : 'Facebook'}</strong> abrió su editor con la
              imagen ya cargada. Revisá y compartí.
            </>
          ) : (
            <>
              Imagen descargada{handoffStatus.captionOk ? ' y caption copiado' : ''}.{' '}
              <strong>{handoffStatus.platform === 'instagram' ? 'Instagram' : 'Facebook'}</strong> se abrió en una pestaña
              nueva: adjuntá el archivo descargado y pegá el texto (Ctrl+V).
            </>
          )}
          {onSetPublished && !isPublished && (
            <button
              type="button"
              onClick={() => onSetPublished(true)}
              className="ml-1 cursor-pointer font-bold underline underline-offset-4"
            >
              ¿Ya la publicaste? Marcala como publicada
            </button>
          )}
        </div>
      )}

      {handoffWarning && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{handoffWarning}</span>
        </div>
      )}

      {fallbackNotice && (
        <div className="rounded-lg border border-amber-300 bg-amber-100 p-3.5 text-xs font-medium text-amber-800 shadow-none flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
            <span>{fallbackNotice}</span>
          </div>
          <button
            onClick={() => setFallbackNotice(null)}
            className="rounded bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-brand-ink hover:bg-amber-500 transition-colors shrink-0 cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* 2. MAIN 2-COLUMN WORKSPACE: CONTROLS (LEFT) + REALTIME CANVAS (RIGHT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: UNIFIED CONTROLS */}
        <div className="lg:col-span-6 space-y-4">
          {renderControls(activeControlTab, false)}
        </div>

        {/* RIGHT COLUMN: REALTIME DYNAMIC CANVAS PREVIEW & QUICK FORMAT SWITCHER */}
        <div className="lg:col-span-6 space-y-4 sticky top-6">
          <div className="rounded-xl border border-brand-navy/15 bg-white p-4 shadow-card space-y-3">
            {/* FORMAT SELECTOR PILLS */}
            <div className="space-y-2 pb-2 border-b border-brand-navy/15">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-brand-navy/80 flex items-center gap-1.5">
                  <Smartphone className="h-3.5 w-3.5 text-brand-primary-deep" />
                  Formato de Publicación
                </span>
                <span className="text-[10px] font-mono text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  {currentFormatConfig.ratioLabel} • {currentFormatConfig.resolutionLabel}
                </span>
              </div>

              {/* QUICK FORMAT BUTTONS */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {HERMES_CARD_FORMATS.map((fmt) => {
                  const isSelected = selectedFormat === fmt.id;
                  return (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => changeCard({ format: fmt.id })}
                      className={`px-2.5 py-1.5 text-[11px] font-bold rounded-md transition-all flex flex-col items-center justify-center cursor-pointer ${
                        isSelected
                          ? 'bg-brand-primary text-brand-ink shadow-none ring-1 ring-brand-primary/60'
                          : 'bg-brand-navy/5 text-brand-navy/80 border border-brand-navy/15 hover:bg-brand-navy/10 hover:text-brand-ink'
                      }`}
                    >
                      <span className="truncate w-full text-center">{fmt.shortName}</span>
                      <span className={`text-[9px] font-mono opacity-80 ${isSelected ? 'text-brand-ink/70' : 'text-brand-navy/60'}`}>
                        {fmt.ratioLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-brand-ink">
                  Vista Previa en Tiempo Real
                </span>
                <span className="text-[10px] font-mono text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  Esquinas Rectas
                </span>
              </div>
              <span className="text-[10px] font-mono text-brand-navy/60 bg-brand-navy/5 px-2 py-0.5 rounded border border-brand-navy/15">
                {currentFormatConfig.resolutionLabel}
              </span>
            </div>

            {/* REAL PIXEL-PERFECT CARD CANVAS WITH DYNAMIC ASPECT RATIO */}
            <div className="w-full flex items-center justify-center bg-brand-navy/5 p-2 border border-brand-navy/10">
              <div className={`relative w-full ${currentFormatConfig.aspectRatioClass} max-w-[420px] mx-auto rounded-none overflow-hidden border border-brand-navy/15 bg-[#090d16] shadow-none transition-all duration-300`}>
                {cardCanvas}
              </div>
            </div>

            {resetCardButton}

            {/* QUICK IMAGE UPLOAD PROMPT IF NO CUSTOM IMAGE */}
            <div className="pt-2 flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-brand-primary-deep hover:text-brand-primary cursor-pointer">
                <Upload className="h-3.5 w-3.5" />
                <span>{isPhotoLoading ? 'Cargando la foto…' : customBgImageUrl ? 'Cambiar imagen subida' : 'Subir imagen para la noticia'}</span>
                <input type="file" accept="image/*" onChange={handleCustomBgUpload} className="hidden" />
              </label>

              {customBgImageUrl && (
                <button
                  onClick={handleRemovePhoto}
                  className="text-[11px] font-medium text-brand-navy/60 hover:text-rose-600 transition-colors cursor-pointer"
                >
                  Quitar imagen subida
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

