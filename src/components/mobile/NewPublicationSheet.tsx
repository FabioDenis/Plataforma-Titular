import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight, FileText, Loader2, Mic, Upload } from 'lucide-react';
import { SAMPLE_NEWS } from '../../data/sampleNews';
import { SampleNewsItem } from '../../types';
import { BottomSheet } from './BottomSheet';

interface NewPublicationSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerateFromUrl: (url: string) => void;
  onGenerateFromText: (text: string) => void;
  onSelectSample: (sample: SampleNewsItem) => void;
  isLoading: boolean;
  loadingStep: string;
  error: string | null;
  isOnline: boolean;
}

const COMING_SOON = [
  { label: 'Nueva entrevista', hint: 'Grabar desde el celular', icon: Mic },
  { label: 'Subir audio', hint: 'WhatsApp, grabadora o radio', icon: Upload },
];

const primaryButton =
  'flex h-13 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-primary text-base font-bold text-brand-ink disabled:cursor-not-allowed disabled:opacity-50';

/** Chooses where the publication starts from. What was typed is kept if the generation fails. */
export const NewPublicationSheet: React.FC<NewPublicationSheetProps> = ({
  isOpen,
  onClose,
  onGenerateFromUrl,
  onGenerateFromText,
  onSelectSample,
  isLoading,
  loadingStep,
  error,
  isOnline,
}) => {
  const [source, setSource] = useState<'url' | 'text'>('url');
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [showSamples, setShowSamples] = useState(false);

  // Once a publication is generated the next one starts clean; after an error the text stays to try again.
  const wasLoading = useRef(false);
  useEffect(() => {
    if (wasLoading.current && !isLoading && !error) {
      setUrl('');
      setText('');
      setSource('url');
    }
    wasLoading.current = isLoading;
  }, [isLoading, error]);

  const handlePaste = async () => {
    try {
      const pasted = await navigator.clipboard.readText();
      if (pasted) setUrl(pasted.trim());
    } catch {
      // Without clipboard permission the user can still paste into the field.
    }
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title={source === 'url' ? 'Nueva publicación' : 'Texto o comunicado'}>
      {!isOnline && !isLoading && (
        <p role="status" className="mb-3 rounded-xl bg-brand-navy p-3 text-sm text-white">
          Sin conexión. Podés dejar el link o el texto escrito y generar cuando vuelva.
        </p>
      )}
      {error && isOnline && !isLoading && (
        <p role="alert" className="mb-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {error}
        </p>
      )}

      {isLoading ? (
        <div role="status" className="py-6 text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-brand-primary-deep" />
          <p className="mt-4 text-base font-semibold text-brand-ink">Armando la publicación</p>
          <p className="mt-1 text-sm text-brand-navy/80">{loadingStep}</p>
          <p className="mt-4 text-sm text-brand-navy/80">Podés cerrar esta ventana: va a quedar en tu bandeja.</p>
        </div>
      ) : source === 'url' ? (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (url.trim()) onGenerateFromUrl(url.trim());
            }}
          >
            <label htmlFor="mobile-news-url" className="text-sm font-semibold text-brand-ink">
              Link de la noticia
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="mobile-news-url"
                type="url"
                inputMode="url"
                autoComplete="off"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://"
                className="h-13 min-w-0 flex-1 rounded-xl border border-brand-navy/25 bg-white px-3.5 text-brand-ink placeholder-brand-navy/60"
              />
              <button
                type="button"
                onClick={handlePaste}
                className="h-13 shrink-0 cursor-pointer rounded-xl border border-brand-navy/20 px-4 text-base font-semibold text-brand-navy"
              >
                Pegar
              </button>
            </div>
            <button type="submit" disabled={!url.trim() || !isOnline} className={`mt-3 ${primaryButton}`}>
              Generar publicación
            </button>
          </form>

          <h3 className="mt-6 text-sm text-brand-navy">O empezá desde</h3>
          <ul className="mt-1 divide-y divide-brand-navy/10">
            <li>
              <button
                type="button"
                onClick={() => setSource('text')}
                className="flex min-h-16 w-full cursor-pointer items-center gap-3 text-left"
              >
                <FileText className="h-6 w-6 shrink-0 text-brand-primary-deep" />
                <span className="flex-1">
                  <span className="block text-base font-semibold text-brand-ink">Texto o comunicado</span>
                  <span className="block text-sm text-brand-navy/80">Pegá una gacetilla o un texto propio</span>
                </span>
                <ChevronRight className="h-5 w-5 text-brand-navy/60" />
              </button>
            </li>
            {COMING_SOON.map(({ label, hint, icon: Icon }) => (
              <li key={label} className="flex min-h-16 items-center gap-3">
                <Icon className="h-6 w-6 shrink-0 text-brand-navy/50" />
                <span className="flex-1">
                  <span className="block text-base font-semibold text-brand-navy/80">{label}</span>
                  <span className="block text-sm text-brand-navy/80">{hint}</span>
                </span>
                <span className="rounded-md bg-brand-navy/10 px-2 py-1 text-xs font-semibold text-brand-navy">Próximamente</span>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={() => setShowSamples((shown) => !shown)}
            aria-expanded={showSamples}
            className="mt-1 h-11 cursor-pointer text-sm font-semibold text-brand-navy underline underline-offset-4"
          >
            Probar con un ejemplo
          </button>
          {showSamples && (
            <ul className="divide-y divide-brand-navy/10">
              {SAMPLE_NEWS.slice(0, 3).map((sample) => (
                <li key={sample.id}>
                  <button
                    type="button"
                    onClick={() => onSelectSample(sample)}
                    disabled={!isOnline}
                    className="min-h-14 w-full cursor-pointer py-2 text-left"
                  >
                    <span className="block text-sm font-semibold text-brand-ink">{sample.title}</span>
                    <span className="block text-sm text-brand-navy/80">{sample.publisher}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) onGenerateFromText(text.trim());
          }}
        >
          <button
            type="button"
            onClick={() => setSource('url')}
            className="-ml-1 flex h-11 cursor-pointer items-center gap-1.5 text-sm font-semibold text-brand-navy"
          >
            <ArrowLeft className="h-4 w-4" /> Volver al link
          </button>
          <label htmlFor="mobile-news-text" className="text-sm font-semibold text-brand-ink">
            Pegá el texto
          </label>
          <p id="mobile-news-text-hint" className="text-sm text-brand-navy/80">
            La primera línea se toma como título.
          </p>
          <textarea
            id="mobile-news-text"
            aria-describedby="mobile-news-text-hint"
            required
            rows={7}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="mt-1.5 w-full resize-none rounded-xl border border-brand-navy/25 bg-white p-3.5 leading-relaxed text-brand-ink"
          />
          <button type="submit" disabled={!text.trim() || !isOnline} className={`mt-2 ${primaryButton}`}>
            Generar publicación
          </button>
        </form>
      )}
    </BottomSheet>
  );
};
