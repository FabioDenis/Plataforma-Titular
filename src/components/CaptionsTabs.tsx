import React, { useRef, useState } from 'react';
import { Copy, Check, Instagram, Facebook, Edit2, Share2, Loader2, RotateCcw } from 'lucide-react';
import { SocialPostsOutput } from '../types';
import {
  buildCopyText,
  captionEditKey,
  CaptionEdits,
  chosenLength,
  CaptionLength,
  CaptionPlatform as Platform,
  createRequestSequence,
  currentCaptionText,
  effectiveLength,
  LoadedLongCaptions,
  LongCaptionsResult,
  LongCaptionStatus,
  longTextFor,
  shouldRequestLong,
  visibleLengthOptions,
} from '../utils/captionLengths';
import { useStoredEdits } from '../hooks/useStoredEdits';

export type { CaptionEdits, LongCaptionsResult };

const LENGTH_LABELS: Record<CaptionLength, string> = { short: 'Corto', medium: 'Medio', long: 'Largo' };

interface CaptionsTabsProps {
  posts: SocialPostsOutput;
  /** Editorial call to action that must close every caption. */
  callToAction?: string;
  /** Generates the long Instagram and Facebook captions on demand. Rejects with a readable message. */
  onRequestLongCaptions?: () => Promise<LongCaptionsResult>;
  /** Reports the text shown for each network (chosen length and edits included), to publish what the user sees. */
  onCaptionsChange?: (captions: Record<Platform, string>) => void;
  publicationId?: string;
  /** Changes already stored with the publication. */
  captionEdits?: CaptionEdits;
  onSaveCaptionEdits?: (publicationId: string, changes: CaptionEdits | null) => Promise<void>;
}

export const CaptionsTabs: React.FC<CaptionsTabsProps> = ({
  posts,
  callToAction,
  onRequestLongCaptions,
  onCaptionsChange,
  publicationId,
  captionEdits = {},
  onSaveCaptionEdits,
}) => {
  const [activePlatform, setActivePlatform] = useState<Platform>('instagram');
  const [copied, setCopied] = useState(false);

  // Inline edits, kept separately per network and length so switching never loses them.
  const [saveFailed, setSaveFailed] = useState(false);
  const { edits, change } = useStoredEdits<CaptionEdits>({
    source: posts,
    publicationId,
    stored: captionEdits,
    save: onSaveCaptionEdits,
    onError: () => setSaveFailed(true),
  });
  // Long captions loaded on demand for the current generation.
  const [loadedLong, setLoadedLong] = useState<LoadedLongCaptions>({});
  const [longStatus, setLongStatus] = useState<LongCaptionStatus>('idle');
  const [longError, setLongError] = useState('');
  const requestSeq = useRef(createRequestSequence());

  // Reset the on-demand texts when a different generation is shown.
  React.useEffect(() => {
    requestSeq.current.invalidate();
    setSaveFailed(false);
    setLoadedLong({});
    setLongStatus('idle');
    setLongError('');
  }, [posts]);

  const lengthOptions = visibleLengthOptions(posts, activePlatform, Boolean(onRequestLongCaptions)).map((id) => ({ id, label: LENGTH_LABELS[id] }));
  const showLengthSelector = lengthOptions.length > 0;
  const longText = longTextFor(posts, activePlatform, loadedLong);
  const activeLength = chosenLength(edits, longText, longStatus);
  const selectedLength = effectiveLength(posts, activePlatform, activeLength);
  const waitingForLong = selectedLength === 'long' && !longText;

  const editKey = captionEditKey(activePlatform, selectedLength);
  const currentText = currentCaptionText(posts, activePlatform, selectedLength, loadedLong, edits);

  React.useEffect(() => {
    const shown = (platform: Platform) =>
      currentCaptionText(posts, platform, effectiveLength(posts, platform, activeLength), loadedLong, edits);
    onCaptionsChange?.({ instagram: shown('instagram'), facebook: shown('facebook') });
  }, [posts, activeLength, loadedLong, edits, onCaptionsChange]);

  const setCurrentCaption = (text: string) => {
    setSaveFailed(false);
    change({ [editKey]: text });
  };

  const requestLong = async () => {
    if (!onRequestLongCaptions) return;
    const seq = requestSeq.current.token();
    setLongStatus('loading');
    setLongError('');
    try {
      const result = await onRequestLongCaptions();
      if (!requestSeq.current.isCurrent(seq)) return;
      setLoadedLong({ instagram: result.instagram.long, facebook: result.facebook.long });
      setLongStatus('idle');
    } catch (err: any) {
      if (!requestSeq.current.isCurrent(seq)) return;
      setLongError(err?.message || 'No se pudo generar la versión larga.');
      setLongStatus('error');
    }
  };

  const handleSelectLength = (length: CaptionLength) => {
    change({ length });
    if (shouldRequestLong(length, longText, longStatus)) void requestLong();
  };

  const handleCopy = () => {
    // Manual upload flow: the shown caption closed by the editorial CTA, plus the hashtags (each skipped when
    // already present).
    navigator.clipboard.writeText(buildCopyText(currentText, callToAction, posts.hashtags));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const charCount = currentText.length;
  const wordCount = currentText.split(/\s+/).filter(Boolean).length;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="rounded-xl border border-brand-navy/15 bg-white p-5 shadow-card">
        {/* Platform Selection Header */}
        <div className="result-row flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-navy/15 pb-4 mb-4">
          <div>
            <h3 className="text-sm font-bold text-brand-ink flex items-center gap-2">
              <Share2 className="h-4 w-4 text-brand-primary-deep" />
              Textos Adaptados para Redes Sociales
            </h3>
            <p className="text-xs text-brand-navy/60 mt-0.5 font-normal">
              Redacción periodística optimizada para canales de difusión institucionales
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Caption length selector (only for generations that include lengths) */}
            {showLengthSelector && (
              <div
                role="group"
                aria-label="Largo del texto"
                className="flex rounded-lg bg-brand-navy/5 p-1 border border-brand-navy/15"
              >
                {lengthOptions.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={selectedLength === option.id}
                    onClick={() => handleSelectLength(option.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      selectedLength === option.id
                        ? 'bg-brand-primary text-brand-ink shadow-xs'
                        : 'text-brand-navy/60 hover:text-brand-ink'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}

            {/* Platform Switcher Buttons */}
            <div className="flex rounded-lg bg-brand-navy/5 p-1 border border-brand-navy/15">
              <button
                onClick={() => setActivePlatform('instagram')}
                className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  activePlatform === 'instagram'
                    ? 'bg-brand-primary text-brand-ink shadow-xs'
                    : 'text-brand-navy/60 hover:text-brand-ink'
                }`}
              >
                <Instagram className="h-3.5 w-3.5 text-brand-ink" />
                <span>Instagram</span>
              </button>

              <button
                onClick={() => setActivePlatform('facebook')}
                className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  activePlatform === 'facebook'
                    ? 'bg-brand-primary text-brand-ink shadow-xs'
                    : 'text-brand-navy/60 hover:text-brand-ink'
                }`}
              >
                <Facebook className="h-3.5 w-3.5 text-brand-ink" />
                <span>Facebook</span>
              </button>
            </div>
          </div>
        </div>

        {/* Caption Content Area */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-brand-navy/60">
            <span className="flex items-center gap-1.5 font-sans text-brand-navy font-semibold">
              <Edit2 className="h-3.5 w-3.5 text-brand-primary-deep" />
              Texto para {activePlatform.toUpperCase()} (editable):
            </span>
            <div className="flex items-center gap-3 text-[11px] font-mono font-medium text-brand-navy/60">
              <span>{charCount} caracteres</span>
              <span>•</span>
              <span>{wordCount} palabras</span>
            </div>
          </div>

          {/* Text Area (or the on-demand long caption status) */}
          {waitingForLong ? (
            <div
              role="status"
              aria-live="polite"
              className="flex min-h-[10rem] flex-col items-center justify-center gap-3 rounded-lg border border-brand-navy/15 bg-brand-navy/5 p-3.5 text-xs text-brand-navy"
            >
              {longStatus === 'error' ? (
                <>
                  <p className="text-center font-medium text-red-700">{longError}</p>
                  <button
                    type="button"
                    onClick={() => void requestLong()}
                    className="flex items-center gap-1.5 rounded-lg bg-brand-primary px-3 py-1.5 text-xs font-bold text-brand-ink hover:bg-brand-primary-hover cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reintentar</span>
                  </button>
                </>
              ) : (
                <span className="flex items-center gap-2 font-medium">
                  <Loader2 className="h-4 w-4 animate-spin text-brand-primary-deep" />
                  Generando versión larga…
                </span>
              )}
            </div>
          ) : (
            <textarea
              rows={7}
              value={currentText}
              onChange={(e) => setCurrentCaption(e.target.value)}
              className="w-full rounded-lg border border-brand-navy/15 bg-white p-3.5 text-xs text-brand-ink leading-relaxed font-sans placeholder-brand-navy/40 focus:border-brand-primary focus:outline-none transition-colors resize-y font-medium"
            />
          )}

          {saveFailed && (
            <p role="alert" className="text-xs text-rose-700">
              No se pudieron guardar los cambios del texto. Si cerrás la publicación, se pierden.
            </p>
          )}
          {!waitingForLong && edits[editKey] !== undefined && (
            <button
              type="button"
              onClick={() => change({ [editKey]: undefined })}
              className="min-h-11 cursor-pointer text-sm font-semibold text-brand-navy underline underline-offset-4"
            >
              Volver al texto original
            </button>
          )}

          {/* Copy Action Bar */}
          <div className="result-row flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2">
            <p className="text-xs text-brand-navy/60">
              Estilo Periodístico:{' '}
              <span className="font-semibold text-brand-navy">
                {activePlatform === 'instagram' && 'Síntesis ejecutiva con hashtags de categoría'}
                {activePlatform === 'facebook' && 'Desarrollo explicativo e informativo'}
              </span>
            </p>

            <button
              onClick={handleCopy}
              disabled={waitingForLong}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold text-brand-ink transition-all cursor-pointer shrink-0 disabled:cursor-not-allowed disabled:opacity-50 ${
                copied
                  ? 'bg-emerald-600'
                  : 'bg-brand-primary hover:bg-brand-primary-hover'
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Copiado al portapapeles</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Copiar Texto y Hashtags ({activePlatform.toUpperCase()})</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
