import React from 'react';
import { PlusSquare, Share } from 'lucide-react';
import { BottomSheet } from './BottomSheet';

/** iPhone has no install button for web apps: these are the steps of its share menu. */
export const InstallSheet: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => (
  <BottomSheet isOpen={isOpen} onClose={onClose} title="Instalar Titular">
    <p className="text-sm text-brand-navy">Queda en la pantalla de inicio y se abre a pantalla completa, como cualquier app.</p>
    <ol className="mt-4 space-y-4 text-base text-brand-ink">
      <li className="flex items-center gap-3">
        <Share className="h-6 w-6 shrink-0 text-brand-primary-deep" aria-hidden="true" />
        <span>
          Tocá <strong>Compartir</strong> en la barra del navegador.
        </span>
      </li>
      <li className="flex items-center gap-3">
        <PlusSquare className="h-6 w-6 shrink-0 text-brand-primary-deep" aria-hidden="true" />
        <span>
          Elegí <strong>Agregar a inicio</strong> y confirmá.
        </span>
      </li>
    </ol>
  </BottomSheet>
);
