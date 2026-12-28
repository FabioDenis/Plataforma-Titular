import React from 'react';
import { BottomSheet } from './mobile/BottomSheet';

interface ResetCardDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const ResetCardDialog: React.FC<ResetCardDialogProps> = ({ isOpen, onClose, onConfirm }) => (
  <BottomSheet isOpen={isOpen} onClose={onClose} title="¿Volver a la placa original?">
    <p className="pb-4 text-sm text-brand-navy">
      Se pierden los cambios de textos, plantilla, colores, formato y zócalo de esta publicación. La foto queda.
    </p>
    <div className="flex gap-2 pb-4">
      <button type="button" onClick={onClose} className="h-12 flex-1 cursor-pointer rounded-xl border border-brand-navy/20 text-base font-semibold text-brand-ink">
        Cancelar
      </button>
      <button type="button" onClick={onConfirm} className="h-12 flex-1 cursor-pointer rounded-xl bg-brand-primary text-base font-bold text-brand-ink">
        Volver a la original
      </button>
    </div>
  </BottomSheet>
);
