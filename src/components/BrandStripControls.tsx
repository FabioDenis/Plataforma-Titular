import React, { useState } from 'react';
import { RotateCcw, Upload } from 'lucide-react';
import {
  BrandStripFields,
  brandStripProps,
  readStripImage,
  STRIP_DECORS,
  STRIP_HEIGHT_RANGE,
  STRIP_TEXT_MAX_LENGTH,
  StripDecor,
  withoutStripFields,
} from '../utils/brandStrip';

const DECOR_LABELS: Record<StripDecor, string> = { diagonals: 'Diagonales', dots: 'Puntos', line: 'Línea', none: 'Liso' };
const box = 'space-y-2 rounded-lg border border-brand-navy/15 bg-brand-navy/5 p-3';
const label = 'block text-xs font-bold text-brand-navy';

interface BrandStripControlsProps<T> {
  customization: T;
  onChange: (next: T) => void;
}

export function BrandStripControls<T extends BrandStripFields & { primaryColor?: string }>({ customization, onChange }: BrandStripControlsProps<T>) {
  const [error, setError] = useState<string | null>(null);
  const strip = brandStripProps({ ...customization, showStrip: true }, '')!;
  const isOn = customization.showStrip === true;
  const update = (changes: BrandStripFields) => onChange({ ...customization, ...changes });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    try {
      update({ showStrip: true, ...(await readStripImage(file)) });
    } catch {
      setError('No se pudo leer esa imagen. Probá con un JPG o PNG.');
    }
  };

  const colorField = (id: string, text: string, value: string, field: 'stripColor' | 'stripDecorColor') => (
    <label htmlFor={id} className="flex items-center justify-between gap-2 text-xs font-bold text-brand-navy">
      {text}
      <input id={id} type="color" value={value} onChange={(e) => update({ [field]: e.target.value })} className="h-8 w-10 cursor-pointer rounded-md border border-brand-navy/15 bg-transparent" />
    </label>
  );

  return (
    <div className="space-y-4">
      <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-bold text-brand-ink">
        <span>
          Mostrar zócalo
          <span className="block text-xs font-normal text-brand-navy">Franja con la marca del medio al pie de la placa.</span>
        </span>
        <input type="checkbox" checked={isOn} onChange={(e) => update({ showStrip: e.target.checked ? true : undefined })} className="h-5 w-5 shrink-0" />
      </label>

      {isOn && (
        <>
          <div className={box}>
            <span className={label}>Diseño propio</span>
            <p className="text-xs text-brand-navy">Subí la franja ya diseñada. Medida ideal: 1080 × 110 píxeles.</p>
            <div className="flex flex-wrap gap-2">
              <label className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-brand-navy/20 bg-white px-3 text-xs font-bold text-brand-ink focus-within:outline-2 focus-within:outline-brand-primary">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                {strip.image ? 'Cambiar imagen' : 'Subir imagen'}
                <input type="file" accept="image/*" onChange={handleUpload} className="sr-only" />
              </label>
              {strip.image && (
                <button type="button" onClick={() => update({ stripImage: undefined, stripHeight: undefined })} className="h-9 cursor-pointer px-2 text-xs font-semibold text-brand-navy underline underline-offset-4">
                  Quitar y armarlo acá
                </button>
              )}
            </div>
            {error && <p role="alert" className="text-xs text-rose-700">{error}</p>}
          </div>

          {!strip.image && (
            <>
              <div className={box} role="group" aria-label="Adornos">
                <span className={label}>Adornos</span>
                <div className="grid grid-cols-4 gap-1.5">
                  {STRIP_DECORS.map((decor) => (
                    <button
                      key={decor}
                      type="button"
                      aria-pressed={strip.decor === decor}
                      onClick={() => update({ stripDecor: decor })}
                      className={`cursor-pointer rounded-md border py-1.5 text-[11px] font-bold ${strip.decor === decor ? 'border-brand-primary-deep bg-brand-primary text-brand-ink' : 'border-brand-navy/15 bg-white text-brand-navy'}`}
                    >
                      {DECOR_LABELS[decor]}
                    </button>
                  ))}
                </div>
              </div>
              <div className={box}>
                {colorField('strip-color', 'Color de fondo', strip.color, 'stripColor')}
                {colorField('strip-decor-color', 'Color de los adornos', strip.decorColor, 'stripDecorColor')}
              </div>
              <div className={box}>
                <label className="flex cursor-pointer items-center justify-between text-xs font-bold text-brand-navy">
                  Mostrar el logo
                  <input type="checkbox" checked={strip.showLogo} onChange={(e) => update({ stripLogo: e.target.checked ? undefined : false })} className="h-4 w-4" />
                </label>
                <label htmlFor="strip-text" className={label}>
                  Texto
                </label>
                <input id="strip-text" type="text" maxLength={STRIP_TEXT_MAX_LENGTH} value={customization.stripText ?? ''} placeholder="La web del medio" onChange={(e) => update({ stripText: e.target.value || undefined })} className="w-full rounded-md border border-brand-navy/20 bg-white p-2 text-xs text-brand-ink" />
              </div>
            </>
          )}

          <div className={box}>
            <label htmlFor="strip-height" className={label}>
              Altura
            </label>
            <input id="strip-height" type="range" min={STRIP_HEIGHT_RANGE.min} max={STRIP_HEIGHT_RANGE.max} value={strip.height} onChange={(e) => update({ stripHeight: Number(e.target.value) })} className="w-full cursor-pointer" />
          </div>
          <button type="button" onClick={() => onChange(withoutStripFields(customization))} className="flex h-9 cursor-pointer items-center gap-1.5 text-xs font-semibold text-brand-navy underline underline-offset-4">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Restablecer zócalo
          </button>
        </>
      )}
    </div>
  );
}
