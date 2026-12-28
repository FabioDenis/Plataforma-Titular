import React from 'react';
import { Upload } from 'lucide-react';
import { BottomSheet } from './mobile/BottomSheet';

interface PlaceholderPhotoDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onUseAnyway: () => void;
}

/** Asked before the card leaves the app with the sample photo. */
export const PlaceholderPhotoDialog: React.FC<PlaceholderPhotoDialogProps> = ({ isOpen, onClose, onUpload, onUseAnyway }) => (
  <BottomSheet isOpen={isOpen} onClose={onClose} title="Esta placa tiene la foto de ejemplo">
    <p className="pb-4 text-sm text-brand-navy">Todavía no subiste la foto de la nota.</p>
    <div className="flex flex-col gap-2 pb-4 sm:flex-row">
      <label className="flex h-12 cursor-pointer sm:flex-1 items-center justify-center gap-2 rounded-xl bg-brand-primary text-base font-bold text-brand-ink focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-ink">
        <Upload className="h-5 w-5" aria-hidden="true" />
        Subir foto
        <input type="file" accept="image/*" onChange={onUpload} className="sr-only" />
      </label>
      <button
        type="button"
        onClick={onUseAnyway}
        className="h-12 cursor-pointer sm:flex-1 rounded-xl border border-brand-navy/20 text-base font-semibold text-brand-ink"
      >
        Usar igual
      </button>
    </div>
  </BottomSheet>
);
