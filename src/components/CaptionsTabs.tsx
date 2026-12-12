import React, { useRef, useState } from 'react';
import { Copy, Check, Instagram, Facebook, Edit2, Share2, Loader2, RotateCcw } from 'lucide-react';
import { SocialPostsOutput } from '../types';

type Platform = 'instagram' | 'facebook';
type CaptionLength = 'short' | 'medium' | 'long';
export type LongCaptionsResult = Record<Platform, { long: string }>;

const LENGTH_OPTIONS: { id: CaptionLength; label: string }[] = [
  { id: 'short', label: 'Corto' },
  { id: 'medium', label: 'Medio' },
  { id: 'long', label: 'Largo' },
];

interface CaptionsTabsProps {
  posts: SocialPostsOutput;
  /** Editorial call to action that must close every caption. */
  callToAction?: string;
  /** Generates the long Instagram and Facebook captions on demand. Rejects with a readable message. */
  onRequestLongCaptions?: () => Promise<LongCaptionsResult>;
}

export const CaptionsTabs: React.FC<CaptionsTabsProps> = ({ posts, callToAction, onRequestLongCaptions }) => {
  const [activePlatform, setActivePlatform] = useState<Platform>('instagram');
  const [activeLength, setActiveLength] = useState<CaptionLength>('medium');
  const [copied, setCopied] = useState(false);

  // Inline edits, kept separately per network and length so switching never loses them.
  const [edits, setEdits] = useState<Record<string, string>>({});
  // Long captions loaded on demand for the current generation.
  const [loadedLong, setLoadedLong] = useState<Partial<Record<Platform, string>>>({});
  const [longStatus, setLongStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [longError, setLongError] = useState('');
  const requestSeq = useRef(0);

  // Reset edits and on-demand texts when a different generation is shown.
  React.useEffect(() => {
    requestSeq.current += 1;
    setEdits({});
    setLoadedLong({});
    setLongStatus('idle');
    setLongError('');
    setActiveLength('medium');
  }, [posts]);

  const lengths = posts.captionLengths?.[activePlatform];
  const showLengthSelector = Boolean(lengths);
  const selectedLength: CaptionLength = showLengthSelector ? activeLength : 'medium';
  const longText = loadedLong[activePlatform] ?? lengths?.long;
  const waitingForLong = selectedLength === 'long' && !longText;
  const lengthOptions = LENGTH_OPTIONS.filter((option) => option.id !== 'long' || onRequestLongCaptions || lengths?.long);

  const baseText = (): string => {
    if (selectedLength === 'short') return lengths?.short || '';
    if (selectedLength === 'long') return longText || '';
    return posts[activePlatform]?.caption || '';
  };

  const editKey = `${activePlatform}:${selectedLength}`;
  const currentText = edits[editKey] ?? baseText();

  const setCurrentCaption = (text: string) => {
    setEdits((previous) => ({ ...previous, [editKey]: text }));
  };

  const requestLong = async () => {
    if (!onRequestLongCaptions) return;
    const seq = requestSeq.current;
    setLongStatus('loading');
    setLongError('');
    try {
      const result = await onRequestLongCaptions();
      if (seq !== requestSeq.current) return;
      setLoadedLong({ instagram: result.instagram.long, facebook: result.facebook.long });
      setLongStatus('idle');
    } catch (err: any) {
      if (seq !== requestSeq.current) return;
      setLongError(err?.message || 'No se pudo generar la versión larga.');
      setLongStatus('error');
    }
  };

  const handleSelectLength = (length: CaptionLength) => {
    setActiveLength(length);
    if (length === 'long' && !longText && longStatus !== 'loading') void requestLong();
  };

  const handleCopy = () => {
    const baseCaption = currentText;
    // The editorial CTA must always close the caption (skip when the AI already appended it).
    const ctaText = callToAction?.trim();
    const caption = ctaText && !baseCaption.includes(ctaText) ? `${baseCaption}

${ctaText}` : baseCaption;
    // Manual upload flow: copy caption + hashtags together (skip if already present).
    const hashtagLine = posts.hashtags?.length
      ? posts.hashtags.map((tag) => (tag.startsWith('#') ? tag : `#${tag}`)).join(' ')
      : '';
    const textToCopy = hashtagLine && !caption.includes(hashtagLine) ? `${caption}\n\n${hashtagLine}` : caption;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const charCount = currentText.length;
  const wordCount = currentText.split(/\s+/).filter(Boolean).length;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="rounded-xl border border-brand-navy/15 bg-white p-5 shadow-card">
        {/* Platform Selection Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-navy/15 pb-4 mb-4">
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

          {/* Copy Action Bar */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2">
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
