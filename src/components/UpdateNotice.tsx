import React from 'react';
import { dismissUpdate, usePwa } from '../pwa/pwa';

export const UpdateNotice: React.FC = () => {
  const { hasUpdate } = usePwa();
  if (!hasUpdate) return null;

  return (
    <div
      role="status"
      className="update-notice fixed inset-x-3 z-40 mx-auto max-w-md rounded-2xl border border-brand-navy/15 bg-white p-4 text-brand-ink shadow-raised"
    >
      <p className="text-base font-bold">Hay una versión nueva de Titular</p>
      <p className="mt-0.5 text-sm text-brand-navy">Se recarga la app. Si estás editando una placa, descargala antes.</p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={dismissUpdate}
          className="h-11 flex-1 cursor-pointer rounded-xl border border-brand-navy/20 text-sm font-semibold"
        >
          Después
        </button>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="h-11 flex-1 cursor-pointer rounded-xl bg-brand-primary text-sm font-bold"
        >
          Actualizar
        </button>
      </div>
    </div>
  );
};
