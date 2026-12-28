import React, { useState } from 'react';
import { Loader2, RotateCcw, Upload } from 'lucide-react';
import { HERMES_OFFICIAL_TEMPLATES, HermesTemplateCustomization } from '../data/hermesOfficialTemplates';
import { OrganizationIdentity } from '../types';
import {
  BrandStripFields,
  BrandStripView,
  CARD_WIDTH,
  readStripImage,
  resolveBrandStrip,
  sameStrip,
  STRIP_ALIGNS,
  STRIP_HEIGHT_RANGE,
  STRIP_STYLES,
  STRIP_TEXT_MAX_LENGTH,
  StripAlign,
  StripStyle,
} from '../utils/brandStrip';
import { BrandStrip } from './BrandStrip';
import { HermesCardCanvas } from './HermesCardCanvas';
import { ScaledCard } from './mobile/ScaledCard';

const STYLE_LABELS: Record<StripStyle, string> = {
  solid: 'Banda',
  split: 'Dos bloques',
  cut: 'Corte',
  echo: 'Eco',
  minimal: 'Mínimo',
  wave: 'Onda',
  capsule: 'Cápsula',
};
const ALIGN_LABELS: Record<StripAlign, string> = { left: 'Izquierda', center: 'Centro', spread: 'A los lados' };
const THUMB_SCALE = 0.32;

const box = 'space-y-2 rounded-lg border border-brand-navy/15 bg-brand-navy/5 p-3';
const label = 'block text-xs font-bold text-brand-navy';
const textButton = 'cursor-pointer text-xs font-semibold text-brand-navy underline underline-offset-4';
const option = (selected: boolean) =>
  `cursor-pointer rounded-md border text-[11px] font-bold ${selected ? 'border-brand-primary-deep bg-brand-primary text-brand-ink' : 'border-brand-navy/15 bg-white text-brand-navy'}`;

export interface BrandStripSwitchProps {
  /** Whether the identity has a strip to show. */
  hasStrip: boolean;
  checked: boolean;
  onChange: (show: boolean) => void;
}

/** The only strip control of the generator: the design is edited in the identity. */
export const BrandStripSwitch: React.FC<BrandStripSwitchProps> = ({ hasStrip, checked, onChange }) => (
  <div className="space-y-2">
    <label className={`flex items-center justify-between gap-3 text-sm font-bold text-brand-ink ${hasStrip ? 'cursor-pointer' : 'opacity-60'}`}>
      Mostrar zócalo
      <input type="checkbox" checked={checked} disabled={!hasStrip} onChange={(e) => onChange(e.target.checked)} className="h-5 w-5 shrink-0" />
    </label>
    {!hasStrip && <p className="text-xs text-brand-navy">Tu medio todavía no tiene zócalo. Crealo en Identidad → Zócalo.</p>}
  </div>
);

const Check: React.FC<{ text: string; checked: boolean; onChange: (checked: boolean) => void }> = ({ text, checked, onChange }) => (
  <label className="flex cursor-pointer items-center justify-between gap-3 text-xs font-bold text-brand-navy">
    {text}
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 shrink-0" />
  </label>
);

interface BrandStripTabProps {
  identity: OrganizationIdentity;
  /** The draft: nothing is stored until `onSave`. */
  fields: BrandStripFields;
  onChange: (fields: BrandStripFields) => void;
  /** Resolves to false when it could not be saved. */
  onSave: () => Promise<boolean>;
}

export const BrandStripTab: React.FC<BrandStripTabProps> = ({ identity, fields, onChange, onSave }) => {
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'failed'>('idle');

  const strip = resolveBrandStrip(fields, identity);
  const update = (changes: BrandStripFields) => onChange({ ...fields, ...changes });
  const hasChanges = !identity.brandStrip || !sameStrip(fields, identity.brandStrip);

  // The upload takes a moment: it must be applied over what was edited meanwhile.
  const updateRef = React.useRef(update);
  updateRef.current = update;
  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    try {
      const uploaded = await readStripImage(file);
      updateRef.current(uploaded);
    } catch {
      setUploadError('No se pudo leer esa imagen. Probá con un JPG o PNG.');
    }
  };

  const handleSave = async () => {
    setSaveState('saving');
    setSaveState((await onSave()) ? 'idle' : 'failed');
  };

  const previewCustomization: HermesTemplateCustomization = identity.activeOfficialTemplateCustomization ?? {
    ...HERMES_OFFICIAL_TEMPLATES[0].defaultCustomization,
    primaryColor: identity.visual.primaryColor,
    secondaryColor: identity.visual.secondaryColor,
  };

  const colorField = (text: string, field: 'background' | 'accent' | 'textColor', automatic: string) => (
    <div className="flex items-center justify-between gap-2">
      <label htmlFor={`strip-${field}`} className={label}>
        {text}
      </label>
      <div className="flex items-center gap-2">
        {fields[field] ? (
          <button type="button" onClick={() => update({ [field]: undefined })} className={textButton}>
            Volver a {automatic}
          </button>
        ) : (
          <span className="text-xs text-brand-navy/70">Usa {automatic}</span>
        )}
        <input
          id={`strip-${field}`}
          type="color"
          value={strip[field]}
          onChange={(e) => update({ [field]: e.target.value })}
          className="h-8 w-10 cursor-pointer rounded-md border border-brand-navy/15 bg-transparent"
        />
      </div>
    </div>
  );

  const textField = (text: string, field: 'name' | 'link', placeholder: string) => (
    <input
      type="text"
      aria-label={text}
      maxLength={STRIP_TEXT_MAX_LENGTH}
      value={fields[field] ?? ''}
      placeholder={placeholder}
      onChange={(e) => update({ [field]: e.target.value || undefined })}
      className="w-full rounded-md border border-brand-navy/20 bg-white p-2 text-xs text-brand-ink focus:border-brand-primary focus:outline-none"
    />
  );

  const thumbnail = (style: StripStyle): BrandStripView => resolveBrandStrip({ ...fields, style, height: undefined }, identity);
  const automaticLink = resolveBrandStrip({}, identity).link;

  return (
    <div className="space-y-4 rounded-lg border border-brand-navy/15 bg-white p-4 shadow-sm sm:p-5">
      <div className="border-b border-brand-navy/10 pb-2">
        <h3 className="text-xs font-semibold text-brand-ink">Zócalo</h3>
        <p className="mt-0.5 text-xs font-normal text-brand-navy/60">Franja con tu marca al pie de las placas. Se arma con el nombre, el logo y los colores de tu medio.</p>
      </div>

      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-2 lg:items-start">
        <div className="lg:order-last">
          <div className="flex h-64 flex-col lg:h-[clamp(18rem,calc(100dvh-24rem),32rem)]">
            <ScaledCard ratio={5 / 4}>
              <HermesCardCanvas
                customization={previewCustomization}
                headline="Así se ve el zócalo en las placas de tu medio"
                subtitle="Los cambios se aplican a las placas cuando guardás."
                category="ACTUALIDAD"
                logoUrl={identity.logoUrl}
                mediaName={identity.name}
                websiteText={automaticLink.toUpperCase()}
                socialSource={identity}
                strip={strip}
              />
            </ScaledCard>
          </div>
        </div>

        {/* The controls scroll on their own, so the preview stays in view. */}
        <div className="max-h-[50dvh] space-y-4 overflow-y-auto overscroll-contain pr-1 scrollbar-thin lg:max-h-[clamp(18rem,calc(100dvh-24rem),32rem)]">
          <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-bold text-brand-ink">
            <span>
              Mostrarlo en las placas nuevas
              <span className="block text-xs font-normal text-brand-navy">En cada placa podés sacarlo o ponerlo desde el editor.</span>
            </span>
            <input type="checkbox" checked={fields.enabled !== false} onChange={(e) => update({ enabled: e.target.checked })} className="h-5 w-5 shrink-0" />
          </label>

          {!strip.image && (
            <>
              <div className={box} role="group" aria-label="Estilo">
                <span className={label}>Estilo</span>
                <div className="grid grid-cols-2 gap-2">
                  {STRIP_STYLES.map((style) => {
                    const view = thumbnail(style);
                    return (
                      <button
                        key={style}
                        type="button"
                        aria-pressed={strip.style === style}
                        onClick={() => update({ style })}
                        className={`flex flex-col items-center gap-1.5 overflow-hidden py-2 ${option(strip.style === style)}`}
                      >
                        <span className="relative block overflow-hidden bg-brand-navy/20" style={{ width: CARD_WIDTH * THUMB_SCALE, height: 22 }} aria-hidden="true">
                          <span
                            className="absolute bottom-0 left-0 block text-left"
                            style={{ width: CARD_WIDTH, transform: `scale(${THUMB_SCALE})`, transformOrigin: 'bottom left' }}
                          >
                            <BrandStrip strip={view} logoUrl={identity.logoUrl} mediaName="" />
                          </span>
                        </span>
                        {STYLE_LABELS[style]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className={box}>
                {colorField('Fondo', 'background', 'el del estilo')}
                {colorField('Acento', 'accent', 'el del estilo')}
                {colorField('Texto', 'textColor', 'el automático')}
              </div>

              <div className={box}>
                <Check text="Mostrar el logo" checked={strip.showLogo} onChange={(checked) => update({ showLogo: checked })} />
                {strip.showLogo &&
                  (identity.logoUrl ? (
                    <Check text="Fondo claro detrás del logo" checked={strip.logoTile} onChange={(checked) => update({ logoTile: checked })} />
                  ) : (
                    <p className="text-xs text-brand-navy">Todavía no cargaste el logo: subilo en Logo e Isotipo.</p>
                  ))}
              </div>

              <div className={box}>
                <Check text="Mostrar el nombre" checked={fields.showName !== false} onChange={(checked) => update({ showName: checked })} />
                {fields.showName !== false && textField('Nombre en el zócalo', 'name', identity.name)}
                <Check text="Mostrar el link" checked={fields.showLink !== false} onChange={(checked) => update({ showLink: checked })} />
                {fields.showLink !== false && textField('Link en el zócalo', 'link', automaticLink || 'Escribí la web o el usuario de tu medio')}
                <Check text="Todo en mayúsculas" checked={strip.uppercase} onChange={(checked) => update({ uppercase: checked })} />
              </div>

              <div className={box} role="group" aria-label="Alineación">
                <span className={label}>Alineación</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {STRIP_ALIGNS.map((align) => (
                    <button key={align} type="button" aria-pressed={strip.align === align} onClick={() => update({ align })} className={`py-2 ${option(strip.align === align)}`}>
                      {ALIGN_LABELS[align]}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <div className={box}>
            <label htmlFor="strip-height" className={label}>
              Altura
            </label>
            <input
              id="strip-height"
              type="range"
              min={STRIP_HEIGHT_RANGE.min}
              max={STRIP_HEIGHT_RANGE.max}
              value={strip.height}
              onChange={(e) => update({ height: Number(e.target.value) })}
              className="w-full cursor-pointer accent-brand-primary"
            />
          </div>

          <div className={box}>
            <span className={label}>Diseño propio</span>
            <p className="text-xs text-brand-navy">Si ya tenés la franja diseñada, subila. Medida ideal: 1080 × 110 píxeles.</p>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-brand-navy/20 bg-white px-3 text-xs font-bold text-brand-ink focus-within:outline-2 focus-within:outline-brand-primary">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                {strip.image ? 'Cambiar imagen' : 'Subir imagen'}
                <input type="file" accept="image/*" onChange={handleUpload} className="sr-only" />
              </label>
              {strip.image && (
                <button type="button" onClick={() => update({ image: undefined, height: undefined })} className={textButton}>
                  Quitar y armarlo acá
                </button>
              )}
            </div>
            {uploadError && (
              <p role="alert" className="text-xs text-rose-700">
                {uploadError}
              </p>
            )}
          </div>
        </div>
      </div>

      {saveState === 'failed' && (
        <p role="alert" className="text-xs text-rose-700">
          No se pudo guardar el zócalo. Revisá tu conexión e intentá de nuevo.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={handleSave}
          disabled={!hasChanges || saveState === 'saving'}
          className="flex h-11 cursor-pointer items-center gap-2 rounded-lg bg-brand-primary px-5 text-sm font-bold text-brand-ink hover:bg-brand-primary-hover disabled:cursor-default disabled:opacity-50"
        >
          {saveState === 'saving' && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {saveState === 'saving' ? 'Guardando…' : 'Guardar zócalo'}
        </button>
        <button type="button" onClick={() => onChange(fields.enabled === false ? { enabled: false } : {})} className={`flex h-9 items-center gap-1.5 ${textButton}`}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Restablecer
        </button>
      </div>
    </div>
  );
};
