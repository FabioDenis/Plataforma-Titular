import React, { useState } from 'react';
import { Check, Copy, Download, Facebook, Instagram, Loader2, RotateCcw, Send, Share2 } from 'lucide-react';
import { isIos } from '../../pwa/pwa';
import { BottomSheet } from './BottomSheet';

type Platform = 'instagram' | 'facebook';

/** Card image prepared when the sheet opens: phones only allow sharing right after a tap. */
export type PreparedImage = { status: 'preparing' } | { status: 'failed' } | { status: 'ready'; dataUrl: string; file: File };

interface ShareSheetProps {
  isOpen: boolean;
  onClose: () => void;
  image: PreparedImage;
  onRetryImage: () => void;
  onDownload: () => void;
  /** Final text per network, as it will be copied or shared. */
  texts: Record<Platform, string>;
  /** Used where the browser cannot share files: downloads the image, copies the text and opens the network. */
  onHandoff: (platform: Platform) => void;
  isPublished: boolean;
  onSetPublished: (published: boolean) => void;
}

const canShareFile = (file: File) => {
  try {
    return typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
};

const rowButton =
  'flex min-h-14 w-full cursor-pointer items-center gap-3 text-left text-base font-medium text-brand-ink disabled:cursor-not-allowed disabled:opacity-50';

export const ShareSheet: React.FC<ShareSheetProps> = ({
  isOpen,
  onClose,
  image,
  onRetryImage,
  onDownload,
  texts,
  onHandoff,
  isPublished,
  onSetPublished,
}) => {
  const [platform, setPlatform] = useState<Platform>('instagram');
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const text = texts[platform];
  const canShareNatively = image.status === 'ready' && canShareFile(image.file);

  const handleShare = async () => {
    if (image.status !== 'ready') return;
    setNotice(null);
    // Some apps (Instagram among them) take the image and drop the text, so it also goes to the clipboard.
    navigator.clipboard?.writeText(text).catch(() => undefined);
    try {
      await navigator.share({ files: [image.file], text });
      setNotice('Si la app no trajo el texto, pegalo: quedó copiado.');
    } catch (err: any) {
      if (err?.name !== 'AbortError') setNotice('No se pudo abrir el menú para compartir. Descargá la imagen y copiá el texto.');
    }
  };

  // On iPhone a download ends in Files, or nowhere from the installed app; its share menu saves to Photos.
  const savesToPhotos = canShareNatively && isIos();
  const handleSaveToPhotos = async () => {
    if (image.status !== 'ready') return;
    try {
      await navigator.share({ files: [image.file] });
    } catch (err: any) {
      if (err?.name !== 'AbortError') setNotice('No se pudo abrir el menú para guardar la imagen. Probá de nuevo.');
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setNotice('No se pudo copiar el texto. Copialo desde la pestaña Textos.');
    }
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="Publicar">
      <div role="group" aria-label="Texto para" className="flex rounded-xl border border-brand-navy/20 p-1">
        {(['instagram', 'facebook'] as const).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={platform === id}
            onClick={() => setPlatform(id)}
            className={`flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-semibold ${
              platform === id ? 'bg-brand-primary text-brand-ink' : 'text-brand-navy'
            }`}
          >
            {id === 'instagram' ? <Instagram className="h-4 w-4" /> : <Facebook className="h-4 w-4" />}
            {id === 'instagram' ? 'Instagram' : 'Facebook'}
          </button>
        ))}
      </div>
      <p className="mt-3 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-brand-navy">{text}</p>

      {image.status === 'preparing' && (
        <p role="status" className="mt-4 flex h-13 items-center justify-center gap-2 rounded-xl bg-brand-navy/5 text-base text-brand-navy">
          <Loader2 className="h-5 w-5 animate-spin" /> Preparando la imagen
        </p>
      )}
      {image.status === 'failed' && (
        <div role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {navigator.onLine ? 'No se pudo preparar la imagen de la placa.' : 'Sin conexión: la imagen se prepara cuando vuelva internet.'}
          <button
            type="button"
            onClick={onRetryImage}
            className="mt-1 flex h-11 cursor-pointer items-center gap-2 font-bold underline underline-offset-4"
          >
            <RotateCcw className="h-4 w-4" /> Reintentar
          </button>
        </div>
      )}
      {image.status === 'ready' && (
        <button
          type="button"
          onClick={canShareNatively ? handleShare : () => onHandoff(platform)}
          className="mt-4 flex h-13 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-primary text-base font-bold text-brand-ink"
        >
          {canShareNatively ? <Share2 className="h-5 w-5" /> : <Send className="h-5 w-5" />}
          {canShareNatively ? 'Compartir imagen y texto' : `Abrir ${platform === 'instagram' ? 'Instagram' : 'Facebook'}`}
        </button>
      )}
      {image.status === 'ready' && (
        <p className="mt-1.5 text-center text-sm text-brand-navy/80">
          {canShareNatively
            ? 'Elegís WhatsApp, Instagram, Facebook u otra app'
            : 'Se descarga la imagen y se copia el texto para que lo pegues'}
        </p>
      )}
      {notice && (
        <p role="status" className="mt-3 rounded-xl bg-brand-primary-soft p-3 text-sm text-brand-ink">
          {notice}
        </p>
      )}

      <ul className="mt-3 divide-y divide-brand-navy/10 border-t border-brand-navy/10">
        <li>
          <button type="button" onClick={savesToPhotos ? handleSaveToPhotos : onDownload} disabled={image.status !== 'ready'} className={rowButton}>
            <Download className="h-5 w-5 shrink-0 text-brand-navy/70" /> {savesToPhotos ? 'Guardar en Fotos (elegí “Guardar imagen”)' : 'Descargar imagen'}
          </button>
        </li>
        <li>
          <button type="button" onClick={handleCopy} className={rowButton}>
            {copied ? <Check className="h-5 w-5 shrink-0 text-emerald-700" /> : <Copy className="h-5 w-5 shrink-0 text-brand-navy/70" />}
            <span aria-live="polite">{copied ? 'Texto copiado' : 'Copiar texto y hashtags'}</span>
          </button>
        </li>
        <li>
          <button type="button" aria-pressed={isPublished} onClick={() => onSetPublished(!isPublished)} className={rowButton}>
            <Send className={`h-5 w-5 shrink-0 ${isPublished ? 'text-emerald-700' : 'text-brand-navy/70'}`} />
            {isPublished ? 'Publicada. Tocá para volver a “Lista”' : 'Ya la publiqué, marcarla como publicada'}
          </button>
        </li>
      </ul>
    </BottomSheet>
  );
};
