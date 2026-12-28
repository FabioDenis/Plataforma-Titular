import React from 'react';
import {
  Palette,
  Type,
  Image as ImageIcon,
  SlidersHorizontal,
  Layers,
  PanelBottom,
  LayoutTemplate,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Upload,
  RotateCcw,
  Sparkles,
  Building2,
  Check,
  CheckCircle2,
  ZoomIn,
  MoveHorizontal,
  MoveVertical,
  Smartphone,
  ChevronDown,
} from 'lucide-react';
import {
  HermesTemplateCustomization,
  HermesOfficialTemplate,
  HERMES_OFFICIAL_TEMPLATES,
  HermesCardFormat,
  HERMES_CARD_FORMATS,
  AVAILABLE_FONTS,
  FONT_WEIGHT_OPTIONS,
  TITLE_SIZE_OPTIONS,
  SUBTITLE_SIZE_OPTIONS,
  CATEGORY_SIZE_OPTIONS,
  LOGO_POSITION_OPTIONS,
  LOGO_SIZE_OPTIONS,
  OVERLAY_STYLE_OPTIONS,
  SUBTITLE_STYLE_OPTIONS,
  CATEGORY_STYLE_OPTIONS,
  COMPOSITION_POSITION_OPTIONS,
} from '../data/hermesOfficialTemplates';
import { BrandStripSwitch, type BrandStripSwitchProps } from './BrandStripControls';
import { groupFontsByCategory, matchFontWeight, pickAvailableWeight, rememberSavedFont } from '../utils/fonts';
import {
  WEBSITE_LINK_DEFAULTS,
  WEBSITE_LINK_WEIGHTS,
  WEBSITE_SIZE_RANGE,
  validWebsiteColor,
  validWebsiteFont,
  validWebsiteSize,
  validWebsiteWeight,
  withWebsiteLinkField,
  withoutWebsiteLinkFields,
  type WebsiteLinkFields,
} from '../utils/websiteLinkStyle';
import {
  LETTER_SPACING_RANGE,
  LINE_HEIGHT_RANGE,
  SUBTITLE_TEXT_DEFAULTS,
  TITLE_TEXT_DEFAULTS,
  hasTextAdjustmentFields,
  shownSubtitleItalic,
  subtitleItalicAvailable,
  titleItalicAvailable,
  titleTextStyle,
  validCategoryFont,
  validLetterSpacing,
  validLineHeight,
  withTextAdjustmentField,
  withoutTextAdjustmentFields,
  type TextAdjustmentFields,
} from '../utils/textAdjustments';

import {
  HIGHLIGHT_STYLES,
  hasHighlightFields,
  highlightRange,
  resolvedHighlight,
  selectionHighlightState,
  unhighlightRange,
  validHighlightColor,
  withHighlightField,
  withoutHighlightFields,
  type HighlightEdit,
  type HighlightStyle,
} from '../utils/highlight';
import {
  ACCENT_BAR_RANGE,
  FRAME_RANGE,
  LINE_LENGTHS,
  LINE_POSITIONS,
  LINE_STYLES,
  TAG_MAX_LENGTH,
  TAG_PRESETS,
  hasGraphicFields,
  resolvedGraphicElements,
  withGraphicField,
  withoutGraphicFields,
  type DividerLineLength,
  type DividerLinePosition,
  type DividerLineStyle,
  type GraphicElementFields,
} from '../utils/graphicElements';

import {
  SOCIAL_DEFAULTS,
  SOCIAL_NETWORK_LABELS,
  SOCIAL_PLACEMENTS,
  SOCIAL_STYLES,
  hasSocialFields,
  networksWithValue,
  normalizeSocialHandle,
  rawSocialHandle,
  selectedSocialNetworks,
  withSocialField,
  withSocialNetworkToggled,
  withoutSocialFields,
  type SocialHandleSource,
  type SocialPlacement,
  type SocialStyle,
} from '../utils/socialHandles';

const FONT_GROUPS = groupFontsByCategory(AVAILABLE_FONTS);

export const EDITOR_TABS = [
  { id: 'format', label: 'Formato', icon: Smartphone },
  { id: 'templates', label: 'Plantillas', icon: LayoutTemplate },
  { id: 'content', label: 'Textos', icon: SlidersHorizontal },
  { id: 'typography', label: 'Tipografía', icon: Type },
  { id: 'colors', label: 'Colores', icon: Palette },
  { id: 'logo', label: 'Logotipo', icon: Building2 },
  { id: 'image', label: 'Imagen & Fondo', icon: ImageIcon },
  { id: 'composition', label: 'Composición', icon: Layers },
  { id: 'strip', label: 'Zócalo', icon: PanelBottom },
];

const SOCIAL_STYLE_LABELS: Record<SocialStyle, string> = { 'icon-handle': 'Ícono + usuario', 'icon-only': 'Solo íconos' };
const SOCIAL_PLACEMENT_LABELS: Record<SocialPlacement, string> = { footer: 'Pie de la placa', 'beside-link': 'Junto al link' };

const LINE_STYLE_LABELS: Record<DividerLineStyle, string> = { solid: 'Sólida', double: 'Doble', dotted: 'Punteada' };
const LINE_LENGTH_LABELS: Record<DividerLineLength, string> = { short: 'Corta', medium: 'Media', full: 'Ancho completo' };
const LINE_POSITION_LABELS: Record<DividerLinePosition, string> = {
  'above-title': 'Arriba del titular',
  'below-title': 'Debajo del titular',
  'above-footer': 'Arriba del pie',
};

/** Row of mutually exclusive option buttons (aria-pressed marks the current one). */
function OptionButtons<T extends string>(props: {
  label: string;
  options: readonly T[];
  labels: Record<T, string>;
  value: T;
  onSelect: (value: T) => void;
}) {
  return (
    <div className="space-y-1.5" role="group" aria-label={props.label}>
      <span className="block text-[11px] font-bold text-brand-navy/60">{props.label}:</span>
      <div className="grid grid-cols-3 gap-1.5">
        {props.options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => props.onSelect(option)}
            aria-pressed={props.value === option}
            className={`py-1.5 text-[11px] font-bold rounded-md border transition-all ${
              props.value === option
                ? 'bg-brand-primary text-brand-ink border-brand-primary-deep'
                : 'bg-white text-brand-navy/80 border-brand-navy/15 hover:text-brand-ink'
            }`}
          >
            {props.labels[option]}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Color picker plus hex field of an optional color; an empty hex field removes the stored color. */
const OptionalColorRow: React.FC<{
  label: string;
  value: string | undefined;
  shown: string;
  placeholder: string;
  onChange: (value: string | undefined) => void;
}> = ({ label, value, shown, placeholder, onChange }) => (
  <div className="space-y-1.5">
    <span className="block text-[11px] font-bold text-brand-navy/60">
      {label}
      {value ? ':' : ' (por defecto, el color primario):'}
    </span>
    <div className="flex items-center gap-2">
      <input
        type="color"
        value={/^#[0-9a-f]{6}$/i.test(shown) ? shown : '#2563eb'}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className="h-7 w-8 rounded-md bg-transparent cursor-pointer border border-brand-navy/15"
      />
      <input
        type="text"
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value || undefined)}
        aria-label={`${label} (hex)`}
        className="w-full rounded-md border border-brand-navy/15 bg-white px-2 py-1 text-xs text-brand-ink font-mono"
      />
    </div>
  </div>
);

const HIGHLIGHT_STYLE_LABELS: Record<HighlightStyle, string> = {
  color: 'Color',
  marker: 'Marcador',
  underline: 'Subrayado',
};

/**
 * Headline/subtitle textarea with "Resaltar" / "Quitar resaltado": the selected words are wrapped in
 * [[...]] (shown as typed in the field, never on the card). The buttons read the textarea's own
 * selection, which survives the blur of tapping a button on touch screens.
 */
const HighlightableTextarea: React.FC<{
  id: string;
  value: string;
  onChange: (value: string) => void;
  rows: number;
  placeholder: string;
  noun: string;
  ariaLabel?: string;
}> = ({ id, value, onChange, rows, placeholder, noun, ariaLabel }) => {
  const ref = React.useRef<HTMLTextAreaElement>(null);
  const [selection, setSelection] = React.useState({ start: 0, end: 0 });
  const pendingSelection = React.useRef<{ start: number; end: number } | null>(null);

  const readSelection = () => {
    const el = ref.current;
    if (el) setSelection({ start: el.selectionStart ?? 0, end: el.selectionEnd ?? 0 });
  };

  // Restore the selection on the highlighted words once the new text is rendered.
  React.useLayoutEffect(() => {
    const el = ref.current;
    const pending = pendingSelection.current;
    if (!el || !pending) return;
    pendingSelection.current = null;
    el.focus();
    el.setSelectionRange(pending.start, pending.end);
    setSelection(pending);
  }, [value]);

  const { canHighlight, canRemove } = selectionHighlightState(value, selection.start, selection.end);

  const apply = (edit: (raw: string, start: number, end: number) => HighlightEdit) => {
    const el = ref.current;
    const start = el?.selectionStart ?? selection.start;
    const end = el?.selectionEnd ?? selection.end;
    const result = edit(value, start, end);
    if (!result.changed) return;
    pendingSelection.current = { start: result.selectionStart, end: result.selectionEnd };
    onChange(result.text);
  };

  const buttonClass =
    'py-1 px-2.5 text-[11px] font-bold rounded-md border transition-all bg-white text-brand-navy/80 border-brand-navy/15 hover:text-brand-ink cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';

  return (
    <>
      <textarea
        id={id}
        ref={ref}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setSelection({ start: e.target.selectionStart ?? 0, end: e.target.selectionEnd ?? 0 });
        }}
        onSelect={readSelection}
        onKeyUp={readSelection}
        onMouseUp={readSelection}
        rows={rows}
        aria-label={ariaLabel}
        aria-describedby={`${id}-highlight-hint`}
        className="w-full rounded-md border border-brand-navy/15 bg-white p-2.5 text-xs text-brand-ink placeholder-brand-navy/40 focus:border-brand-primary focus:outline-hidden"
        placeholder={placeholder}
      />
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => apply(highlightRange)}
          disabled={!canHighlight}
          className={buttonClass}
        >
          Resaltar
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => apply(unhighlightRange)}
          disabled={!canRemove}
          className={buttonClass}
        >
          Quitar resaltado
        </button>
      </div>
      <p id={`${id}-highlight-hint`} className="text-[10.5px] text-brand-navy/60">
        Seleccioná palabras {noun} y tocá «Resaltar». En este campo quedan entre [[ ]]; los corchetes no se ven en la
        placa ni en la imagen.
      </p>
    </>
  );
};

const ITALIC_UNAVAILABLE = 'Cursiva no disponible en esta fuente';

/** Collapsed "Más opciones" block of the Tipografía tab, with a "Restablecer" that clears its fields. */
const MoreOptionsSection: React.FC<{
  title: string;
  description: string;
  open: boolean;
  onToggle: () => void;
  canReset: boolean;
  onReset: () => void;
  children: React.ReactNode;
}> = ({ title, description, open, onToggle, canReset, onReset, children }) => (
  <div className="bg-brand-navy/5 border border-brand-navy/15 rounded-lg">
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className="w-full flex items-center justify-between p-3 text-xs font-bold text-brand-navy cursor-pointer"
    >
      <span>{title}</span>
      <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
    </button>
    {open && (
      <div className="px-3 pb-3 space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-[10.5px] text-brand-navy/60">{description}</p>
          <button
            type="button"
            onClick={onReset}
            disabled={!canReset}
            className="flex items-center gap-1 text-[11px] font-bold text-brand-navy/60 hover:text-brand-ink cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Restablecer</span>
          </button>
        </div>
        {children}
      </div>
    )}
  </div>
);

/** Line height, letter spacing, uppercase and italic controls of the headline or the subtitle. */
const TextAdjustmentRows: React.FC<{
  idPrefix: string;
  noun: string;
  lineHeight: number | undefined;
  defaultLineHeight: number;
  onLineHeight: (value: number) => void;
  letterSpacing: number | undefined;
  defaultLetterSpacing: number;
  onLetterSpacing: (value: number) => void;
  uppercase: boolean;
  onUppercase: (checked: boolean) => void;
  italic: boolean;
  italicAvailable: boolean;
  onItalic: (checked: boolean) => void;
}> = (props) => {
  const lineHeight = props.lineHeight ?? props.defaultLineHeight;
  const letterSpacing = props.letterSpacing ?? props.defaultLetterSpacing;
  // Turning italic off is always possible; turning it on needs a real italic face (no faux oblique).
  const italicDisabled = !props.italic && !props.italicAvailable;
  return (
    <>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-bold text-brand-navy/60">
          <label htmlFor={`${props.idPrefix}-line-height`}>Interlineado:</label>
          <span className="font-mono text-brand-primary-deep">
            {Number(lineHeight.toFixed(3))}
            {props.lineHeight === undefined ? ' (como hoy)' : ''}
          </span>
        </div>
        <input
          id={`${props.idPrefix}-line-height`}
          type="range"
          min={LINE_HEIGHT_RANGE.min}
          max={LINE_HEIGHT_RANGE.max}
          step={LINE_HEIGHT_RANGE.step}
          value={lineHeight}
          onChange={(e) => props.onLineHeight(Math.round(Number(e.target.value) * 100) / 100)}
          aria-label={`Interlineado ${props.noun}`}
          className="w-full h-1.5 bg-brand-navy/10 rounded-full accent-brand-primary cursor-pointer"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-bold text-brand-navy/60">
          <label htmlFor={`${props.idPrefix}-letter-spacing`}>Espaciado entre letras:</label>
          <span className="font-mono text-brand-primary-deep">
            {Number(letterSpacing.toFixed(3))}em
            {props.letterSpacing === undefined ? ' (como hoy)' : ''}
          </span>
        </div>
        <input
          id={`${props.idPrefix}-letter-spacing`}
          type="range"
          min={LETTER_SPACING_RANGE.min}
          max={LETTER_SPACING_RANGE.max}
          step={LETTER_SPACING_RANGE.step}
          value={letterSpacing}
          onChange={(e) => props.onLetterSpacing(Math.round(Number(e.target.value) * 100) / 100)}
          aria-label={`Espaciado entre letras ${props.noun}`}
          className="w-full h-1.5 bg-brand-navy/10 rounded-full accent-brand-primary cursor-pointer"
        />
      </div>

      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={props.uppercase}
          onChange={(e) => props.onUppercase(e.target.checked)}
          className="h-4 w-4 rounded-md border-brand-navy/15 bg-white text-brand-primary focus:ring-0"
        />
        <span className="text-[11px] font-bold text-brand-navy/80">Todo en mayúsculas</span>
      </label>

      <label
        className={`flex items-center gap-2 ${italicDisabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
        title={italicDisabled ? ITALIC_UNAVAILABLE : undefined}
      >
        <input
          type="checkbox"
          checked={props.italic}
          disabled={italicDisabled}
          onChange={(e) => props.onItalic(e.target.checked)}
          aria-describedby={italicDisabled ? `${props.idPrefix}-italic-hint` : undefined}
          className="h-4 w-4 rounded-md border-brand-navy/15 bg-white text-brand-primary focus:ring-0 disabled:opacity-40"
        />
        <span className={`text-[11px] font-bold ${italicDisabled ? 'text-brand-navy/40' : 'text-brand-navy/80'}`}>Cursiva</span>
        {italicDisabled && (
          <span id={`${props.idPrefix}-italic-hint`} className="text-[10px] text-brand-navy/50">
            ({ITALIC_UNAVAILABLE})
          </span>
        )}
      </label>
    </>
  );
};

const WEBSITE_WEIGHT_LABELS: Record<number, string> = {
  300: 'Light',
  400: 'Regular',
  500: 'Medium',
  600: 'Semibold',
  700: 'Bold',
  800: 'Extrabold',
  900: 'Black',
};

export interface HermesUnifiedEditorControlsProps {
  customization: HermesTemplateCustomization;
  onChangeCustomization: (updated: HermesTemplateCustomization) => void;
  selectedTemplateId: string;
  onSelectTemplate: (template: HermesOfficialTemplate) => void;
  selectedFormat?: HermesCardFormat;
  onChangeFormat?: (format: HermesCardFormat) => void;
  // Optional content fields for when in Generator editor
  headline?: string;
  onChangeHeadline?: (val: string) => void;
  subtitle?: string;
  onChangeSubtitle?: (val: string) => void;
  category?: string;
  onChangeCategory?: (val: string) => void;
  // Image transformation props
  imageZoom?: number;
  onChangeImageZoom?: (val: number) => void;
  imageOffsetX?: number;
  onChangeImageOffsetX?: (val: number) => void;
  imageOffsetY?: number;
  onChangeImageOffsetY?: (val: number) => void;
  onResetImageTransform?: () => void;
  onUploadImage?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onUploadLogo?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  activeControlTab: string;
  onChangeControlTab: (tab: string) => void;
  isIdentityMode?: boolean;
  /** Renders just the active panel, without tab bar or frame, for hosts with their own navigation (phones). */
  onlyActivePanel?: boolean;
  /** The outlet's social accounts (active identity), offered in "Más opciones: Redes en la placa". */
  socialSource?: SocialHandleSource;
  /** Switch of the brand strip on this card; without it the "Zócalo" tool is not offered (it is edited in Identidad). */
  stripSwitch?: BrandStripSwitchProps;
}

const PRESET_COLOR_SWATCHES = [
  { name: 'Azul Prensa', hex: '#2563eb' },
  { name: 'Rojo Urgente', hex: '#dc2626' },
  { name: 'Verde Esmeralda', hex: '#059669' },
  { name: 'Ámbar Dorado', hex: '#d97706' },
  { name: 'Púrpura Digital', hex: '#7c3aed' },
  { name: 'Azul Marino', hex: '#1e40af' },
  { name: 'Gris Grafito', hex: '#475569' },
  { name: 'Cian Moderno', hex: '#0284c7' },
];

export const HermesUnifiedEditorControls: React.FC<HermesUnifiedEditorControlsProps> = ({
  customization,
  onChangeCustomization,
  selectedTemplateId,
  onSelectTemplate,
  selectedFormat = 'instagram-feed',
  onChangeFormat,
  headline,
  onChangeHeadline,
  subtitle,
  onChangeSubtitle,
  category,
  onChangeCategory,
  imageZoom = 100,
  onChangeImageZoom,
  imageOffsetX = 0,
  onChangeImageOffsetX,
  imageOffsetY = 0,
  onChangeImageOffsetY,
  onResetImageTransform,
  onUploadImage,
  onUploadLogo,
  activeControlTab,
  onChangeControlTab,
  isIdentityMode = false,
  onlyActivePanel = false,
  socialSource,
  stripSwitch,
}) => {
  const update = (partial: Partial<HermesTemplateCustomization>) => {
    onChangeCustomization({
      ...customization,
      ...partial,
    });
  };

  // A saved font that is no longer offered keeps rendering and stays selectable for the whole session,
  // even after picking a listed font.
  const [savedFont, setSavedFont] = React.useState<string | null>(() =>
    rememberSavedFont(AVAILABLE_FONTS, null, customization.fontFamily)
  );
  React.useEffect(() => {
    setSavedFont((previous) => rememberSavedFont(AVAILABLE_FONTS, previous, customization.fontFamily));
  }, [customization.fontFamily]);

  // Weights the current font has a real face for; undefined for fonts outside the list (all enabled).
  const fontWeights = AVAILABLE_FONTS.find((font) => font.id === customization.fontFamily)?.weights;
  const shownTitleWeight = pickAvailableWeight(FONT_WEIGHT_OPTIONS, fontWeights, customization.titleWeight);
  const selectFont = (fontFamily: string) => {
    const weights = AVAILABLE_FONTS.find((font) => font.id === fontFamily)?.weights;
    const titleWeight = pickAvailableWeight(FONT_WEIGHT_OPTIONS, weights, customization.titleWeight);
    update({ fontFamily, titleWeight: titleWeight as HermesTemplateCustomization['titleWeight'] });
  };

  // Link del medio (footer): optional fields, collapsed under "Más opciones".
  const [showWebsiteOptions, setShowWebsiteOptions] = React.useState(false);
  const setWebsiteField = <K extends keyof WebsiteLinkFields>(key: K, value: WebsiteLinkFields[K]) =>
    onChangeCustomization(withWebsiteLinkField(customization, key, value));
  const websiteFont = validWebsiteFont(AVAILABLE_FONTS, customization.websiteFontFamily);
  const websiteFontWeights = AVAILABLE_FONTS.find((font) => font.id === websiteFont)?.weights;
  const websiteSize = validWebsiteSize(customization.websiteSize) ?? WEBSITE_LINK_DEFAULTS.sizePx;
  const requestedWebsiteWeight = validWebsiteWeight(customization.websiteWeight) ?? WEBSITE_LINK_DEFAULTS.weight;
  const websiteWeightOptions = WEBSITE_LINK_WEIGHTS.filter((w) => !websiteFontWeights || websiteFontWeights.includes(w));
  const shownWebsiteWeight = websiteWeightOptions.includes(requestedWebsiteWeight)
    ? requestedWebsiteWeight
    : matchFontWeight(websiteWeightOptions, requestedWebsiteWeight);
  const websiteColor = validWebsiteColor(customization.websiteColor);
  const hasWebsiteFields =
    customization.websiteFontFamily !== undefined ||
    customization.websiteSize !== undefined ||
    customization.websiteWeight !== undefined ||
    customization.websiteUppercase !== undefined ||
    customization.websiteColor !== undefined;
  const selectWebsiteFont = (fontFamily: string) => {
    let next = withWebsiteLinkField(customization, 'websiteFontFamily', fontFamily || undefined);
    // Like the headline: a chosen weight the new font lacks moves to the face the browser would use.
    const weights = AVAILABLE_FONTS.find((font) => font.id === fontFamily)?.weights;
    const chosen = validWebsiteWeight(customization.websiteWeight);
    if (weights && chosen !== undefined && !weights.includes(chosen)) {
      const usable = WEBSITE_LINK_WEIGHTS.filter((w) => weights.includes(w));
      if (usable.length > 0) next = withWebsiteLinkField(next, 'websiteWeight', matchFontWeight(usable, chosen));
    }
    onChangeCustomization(next);
  };

  // Ajustes de texto opcionales (titular, bajada, categoría), plegados en "Más opciones".
  const [showTitleOptions, setShowTitleOptions] = React.useState(false);
  const [showSubtitleOptions, setShowSubtitleOptions] = React.useState(false);
  const [showCategoryOptions, setShowCategoryOptions] = React.useState(false);
  const setTextField = <K extends keyof TextAdjustmentFields>(key: K, value: TextAdjustmentFields[K]) =>
    onChangeCustomization(withTextAdjustmentField(customization, key, value));
  const categoryFont = validCategoryFont(AVAILABLE_FONTS, customization.categoryFontFamily);

  // Resaltado (palabras marcadas con [[ ]]): estilo y color opcionales, plegados en "Más opciones".
  const [showHighlightOptions, setShowHighlightOptions] = React.useState(false);
  const highlight = resolvedHighlight(customization);
  const highlightColor = validHighlightColor(customization.highlightColor);

  // Elementos gráficos opcionales (Composición): un interruptor y 1-2 ajustes por elemento; el resto plegado.
  const [showGraphicOptions, setShowGraphicOptions] = React.useState(false);
  const graphic = resolvedGraphicElements(customization);
  const setGraphicField = <K extends keyof GraphicElementFields>(key: K, value: GraphicElementFields[K]) =>
    onChangeCustomization(withGraphicField(customization, key, value));
  const switchClass = 'h-4 w-4 rounded-md border-brand-navy/15 bg-white text-brand-primary focus:ring-0';

  // Redes en la placa (cuentas de la identidad): opcionales, plegadas en "Más opciones" junto al link.
  const [showSocialOptions, setShowSocialOptions] = React.useState(false);
  const availableSocial = networksWithValue(socialSource);
  const chosenSocial = selectedSocialNetworks(customization, availableSocial);
  const socialOn = customization.showSocialHandles === true;
  const socialStyle = SOCIAL_STYLES.includes(customization.socialStyle as SocialStyle)
    ? (customization.socialStyle as SocialStyle)
    : SOCIAL_DEFAULTS.style;
  const socialPlacement = SOCIAL_PLACEMENTS.includes(customization.socialPlacement as SocialPlacement)
    ? (customization.socialPlacement as SocialPlacement)
    : SOCIAL_DEFAULTS.placement;
  const rangeClass = 'w-full h-1.5 bg-brand-navy/10 rounded-full accent-brand-primary cursor-pointer';

  return (
    <div className={onlyActivePanel ? '' : 'flex flex-col bg-white border border-brand-navy/15 rounded-xl overflow-hidden shadow-card'}>
      {/* 1. TOP TAB NAVIGATION BAR (2 rows of 4 so every label stays readable) */}
      {!onlyActivePanel && (
        <div className="grid grid-cols-4 border-b border-brand-navy/15 bg-white p-1.5 gap-1">
          {EDITOR_TABS.filter((tab) => tab.id !== 'strip' || stripSwitch).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeControlTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onChangeControlTab(tab.id)}
                title={tab.label}
                className={`flex flex-col sm:flex-row items-center justify-center gap-1 px-1.5 py-2 text-[10px] sm:text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                  isActive
                    ? 'bg-brand-primary text-brand-ink shadow-none border-b-2 border-brand-primary-deep'
                    : 'text-brand-navy/80 hover:text-brand-ink hover:bg-brand-navy/10'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-brand-ink' : 'text-brand-navy/50'}`} />
                <span className="whitespace-nowrap leading-tight">{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* 2. TAB CONTENT PANELS */}
      <div className={onlyActivePanel ? 'space-y-4' : 'p-4 space-y-4 max-h-[620px] overflow-y-auto scrollbar-thin'}>
        {/* ======================================================== */}
        {/* TAB 0: FORMATOS DE PUBLICACIÓN (FEED 4:5, STORY 9:16, ETC) */}
        {/* ======================================================== */}
        {activeControlTab === 'format' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-brand-navy/15">
              <div>
                <h4 className="text-xs font-bold text-brand-ink uppercase tracking-wider flex items-center gap-1.5">
                  <Smartphone className="h-3.5 w-3.5 text-brand-primary-deep" /> Formatos de Redes Sociales
                </h4>
                <p className="text-[11px] text-brand-navy/60">
                  Selecciona la relación de aspecto real y resolución para la publicación.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {HERMES_CARD_FORMATS.map((fmt) => {
                const isSelected = selectedFormat === fmt.id;
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => onChangeFormat && onChangeFormat(fmt.id)}
                    className={`rounded-md border p-3.5 text-left flex flex-col justify-between transition-all cursor-pointer ${
                      isSelected
                        ? 'border-brand-primary bg-brand-primary-soft ring-1 ring-brand-primary/60 shadow-none'
                        : 'border-brand-navy/15 bg-brand-navy/5 hover:border-brand-navy/40 hover:bg-brand-navy/10'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[9.5px] font-mono font-bold px-2 py-0.5 bg-brand-navy/5 border border-brand-navy/15 text-brand-navy rounded">
                          {fmt.ratioLabel}
                        </span>
                        {isSelected && (
                          <div className="bg-brand-primary text-brand-ink p-0.5 rounded">
                            <Check className="h-3 w-3" />
                          </div>
                        )}
                      </div>

                      <div>
                        <h5 className="text-xs font-bold text-brand-ink">{fmt.name}</h5>
                        <p className="text-[10.5px] font-mono text-brand-navy/60 mt-0.5">
                          {fmt.resolutionLabel}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 pt-2 border-t border-brand-navy/10 flex items-center justify-between text-[10px]">
                      <span className="text-brand-navy/60">{fmt.network}</span>
                      <span className={`font-bold ${isSelected ? 'text-brand-primary-deep' : 'text-brand-navy/50'}`}>
                        {isSelected ? 'Activo' : 'Seleccionar'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-md border border-brand-navy/15 bg-white p-3 text-[11px] text-brand-navy/80 space-y-1">
              <span className="font-bold text-brand-ink block">📐 Adaptabilidad Proporcional</span>
              <p className="text-[10.5px] text-brand-navy/60">
                Al alternar entre Instagram Feed (4:5) e Instagram Story (9:16), todos los componentes gráficos, tipografías y márgenes de seguridad se recalculan proporcionalmente sin deformar la imagen ni recortar titulares.
              </p>
            </div>
          </div>
        )}
        {/* ======================================================== */}
        {/* TAB 1: PLANTILLAS OFICIALES */}
        {/* ======================================================== */}
        {activeControlTab === 'templates' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-brand-navy/15">
              <div>
                <h4 className="text-xs font-bold text-brand-ink uppercase tracking-wider flex items-center gap-1.5">
                  <LayoutTemplate className="h-3.5 w-3.5 text-brand-primary-deep" /> Plantillas Oficiales de Titular
                </h4>
                <p className="text-[11px] text-brand-navy/60">
                  Selecciona el arquetipo visual adaptado a la identidad de tu medio.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {HERMES_OFFICIAL_TEMPLATES.map((tpl) => {
                const isSelected = selectedTemplateId === tpl.id;
                return (
                  <div
                    key={tpl.id}
                    onClick={() => onSelectTemplate(tpl)}
                    className={`rounded-md border p-3 flex flex-col justify-between transition-all cursor-pointer ${
                      isSelected
                        ? 'border-brand-primary bg-brand-primary-soft ring-1 ring-brand-primary/60 shadow-none'
                        : 'border-brand-navy/15 bg-brand-navy/5 hover:border-brand-navy/40 hover:bg-brand-navy/10'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span
                          className="text-[9px] font-black px-2 py-0.5 text-white uppercase tracking-wider rounded-none"
                          style={{ backgroundColor: tpl.badgeBg }}
                        >
                          {tpl.badgeText}
                        </span>
                        {isSelected && (
                          <div className="bg-brand-primary text-brand-ink p-0.5 rounded">
                            <Check className="h-3 w-3" />
                          </div>
                        )}
                      </div>

                      <h5 className="text-xs font-bold text-brand-ink">{tpl.name}</h5>
                      <p className="text-[10px] text-brand-navy/80 line-clamp-2">{tpl.description}</p>
                    </div>

                    <button
                      type="button"
                      className={`mt-3 w-full py-1.5 text-[11px] font-bold rounded-md transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-brand-primary text-brand-ink'
                          : 'bg-brand-navy/10 text-brand-navy/80 hover:bg-brand-primary hover:text-brand-ink'
                      }`}
                    >
                      {isSelected ? '✓ Seleccionada' : 'Usar esta plantilla'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: TEXTOS & CONTENIDO */}
        {/* ======================================================== */}
        {activeControlTab === 'content' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-brand-navy/15">
              <h4 className="text-xs font-bold text-brand-ink uppercase tracking-wider flex items-center gap-1.5">
                <SlidersHorizontal className="h-3.5 w-3.5 text-brand-primary-deep" /> Textos y Alineación
              </h4>
            </div>

            {/* EDITABLE TITULAR (If provided) */}
            {onChangeHeadline && headline !== undefined && (
              <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-2">
                <label htmlFor="headline-text" className="block text-xs font-bold text-brand-navy">
                  Titular Principal:
                </label>
                <HighlightableTextarea
                  id="headline-text"
                  value={headline}
                  onChange={onChangeHeadline}
                  rows={3}
                  noun="del titular"
                  placeholder="Escribe el titular de la publicación..."
                />
              </div>
            )}

            {/* TITULAR ALIGNMENT */}
            <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-2">
              <label className="block text-xs font-bold text-brand-navy">Alineación del Titular:</label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'left', label: 'Izquierda', icon: AlignLeft },
                  { id: 'center', label: 'Centro', icon: AlignCenter },
                  { id: 'right', label: 'Derecha', icon: AlignRight },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const isSelected = (customization.titleAlign || customization.textAlign) === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => update({ titleAlign: opt.id as any, textAlign: opt.id as any })}
                      className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-bold rounded-md border transition-all ${
                        isSelected
                          ? 'bg-brand-primary text-brand-ink border-brand-primary-deep'
                          : 'bg-white text-brand-navy/80 border-brand-navy/15 hover:text-brand-ink'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* EDITABLE SUBTÍTULO */}
            <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-brand-navy">Subtítulo / Bajada:</label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customization.showSubtitle}
                    onChange={(e) => update({ showSubtitle: e.target.checked })}
                    className="h-4 w-4 rounded-md border-brand-navy/15 bg-white text-brand-primary focus:ring-0"
                  />
                  <span className="text-[11px] font-bold text-brand-navy/80">Mostrar</span>
                </label>
              </div>

              {customization.showSubtitle && (
                <>
                  {onChangeSubtitle && subtitle !== undefined && (
                    <HighlightableTextarea
                      id="subtitle-text"
                      value={subtitle}
                      onChange={onChangeSubtitle}
                      rows={2}
                      noun="de la bajada"
                      ariaLabel="Subtítulo / Bajada"
                      placeholder="Texto de la bajada o resumen..."
                    />
                  )}

                  {/* Subtitle Alignment */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-brand-navy/60">Alineación del Subtítulo:</span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'left', label: 'Izquierda', icon: AlignLeft },
                        { id: 'center', label: 'Centro', icon: AlignCenter },
                        { id: 'right', label: 'Derecha', icon: AlignRight },
                      ].map((opt) => {
                        const Icon = opt.icon;
                        const isSelected = (customization.subtitleAlign || customization.textAlign) === opt.id;
                        return (
                          <button
                            key={opt.id}
                            onClick={() => update({ subtitleAlign: opt.id as any })}
                            className={`flex items-center justify-center gap-1.5 py-1 text-[11px] font-bold rounded-md border transition-all ${
                              isSelected
                                ? 'bg-brand-primary text-brand-ink border-brand-primary-deep'
                                : 'bg-white text-brand-navy/80 border-brand-navy/15 hover:text-brand-ink'
                            }`}
                          >
                            <Icon className="h-3 w-3" />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Subtitle Style */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-brand-navy/60">Estilo de Subtítulo:</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {SUBTITLE_STYLE_OPTIONS.map((style) => (
                        <button
                          key={style.id}
                          onClick={() => update({ subtitleStyle: style.id as any })}
                          className={`py-1.5 px-2 text-[11px] font-bold rounded-md border text-left truncate transition-all ${
                            customization.subtitleStyle === style.id
                              ? 'bg-brand-primary text-brand-ink border-brand-primary-deep'
                              : 'bg-white text-brand-navy/80 border-brand-navy/15 hover:text-brand-ink'
                          }`}
                        >
                          {style.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* MÁS OPCIONES: RESALTADO (plegado por defecto) */}
            <MoreOptionsSection
              title="Más opciones: Resaltado"
              description="Cómo se ven las palabras resaltadas del titular y la bajada."
              open={showHighlightOptions}
              onToggle={() => setShowHighlightOptions((open) => !open)}
              canReset={hasHighlightFields(customization)}
              onReset={() => onChangeCustomization(withoutHighlightFields(customization))}
            >
              <div className="space-y-1.5">
                <span className="block text-[11px] font-bold text-brand-navy/60">Estilo del resaltado:</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {HIGHLIGHT_STYLES.map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() =>
                        // 'color' is the default look: no field is stored for it.
                        onChangeCustomization(
                          withHighlightField(customization, 'highlightStyle', style === 'color' ? undefined : style)
                        )
                      }
                      aria-pressed={highlight.style === style}
                      className={`py-1.5 text-[11px] font-bold rounded-md border transition-all ${
                        highlight.style === style
                          ? 'bg-brand-primary text-brand-ink border-brand-primary-deep'
                          : 'bg-white text-brand-navy/80 border-brand-navy/15 hover:text-brand-ink'
                      }`}
                    >
                      {HIGHLIGHT_STYLE_LABELS[style]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-[11px] font-bold text-brand-navy/60">
                  Color del resaltado{highlightColor ? ':' : ' (por defecto, el color primario):'}
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={/^#[0-9a-f]{6}$/i.test(highlight.color) ? highlight.color : '#2563eb'}
                    onChange={(e) => onChangeCustomization(withHighlightField(customization, 'highlightColor', e.target.value))}
                    aria-label="Color del resaltado"
                    className="h-7 w-8 rounded-md bg-transparent cursor-pointer border border-brand-navy/15"
                  />
                  <input
                    type="text"
                    value={customization.highlightColor ?? ''}
                    placeholder={customization.primaryColor}
                    onChange={(e) =>
                      onChangeCustomization(withHighlightField(customization, 'highlightColor', e.target.value || undefined))
                    }
                    aria-label="Color del resaltado (hex)"
                    className="w-full rounded-md border border-brand-navy/15 bg-white px-2 py-1 text-xs text-brand-ink font-mono"
                  />
                </div>
              </div>
            </MoreOptionsSection>

            {/* EDITABLE CATEGORÍA / SECCIÓN */}
            <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-brand-navy">Categoría / Sección:</label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customization.showCategory}
                    onChange={(e) => update({ showCategory: e.target.checked })}
                    className="h-4 w-4 rounded-md border-brand-navy/15 bg-white text-brand-primary focus:ring-0"
                  />
                  <span className="text-[11px] font-bold text-brand-navy/80">Mostrar</span>
                </label>
              </div>

              {customization.showCategory && (
                <>
                  {onChangeCategory && category !== undefined && (
                    <input
                      type="text"
                      value={category}
                      onChange={(e) => onChangeCategory(e.target.value)}
                      className="w-full rounded-md border border-brand-navy/15 bg-white px-2.5 py-1.5 text-xs text-brand-ink placeholder-brand-navy/40 focus:border-brand-primary focus:outline-hidden"
                      placeholder="Ej: ACTUALIDAD, POLÍTICA..."
                    />
                  )}

                  {/* Category Alignment */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-brand-navy/60">Alineación de Categoría:</span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'left', label: 'Izquierda', icon: AlignLeft },
                        { id: 'center', label: 'Centro', icon: AlignCenter },
                        { id: 'right', label: 'Derecha', icon: AlignRight },
                      ].map((opt) => {
                        const Icon = opt.icon;
                        const isSelected = (customization.categoryAlign || customization.textAlign) === opt.id;
                        return (
                          <button
                            key={opt.id}
                            onClick={() => update({ categoryAlign: opt.id as any })}
                            className={`flex items-center justify-center gap-1.5 py-1 text-[11px] font-bold rounded-md border transition-all ${
                              isSelected
                                ? 'bg-brand-primary text-brand-ink border-brand-primary-deep'
                                : 'bg-white text-brand-navy/80 border-brand-navy/15 hover:text-brand-ink'
                            }`}
                          >
                            <Icon className="h-3 w-3" />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Category Style */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-brand-navy/60">Diseño de Categoría:</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {CATEGORY_STYLE_OPTIONS.map((style) => (
                        <button
                          key={style.id}
                          onClick={() => update({ categoryStyle: style.id as any })}
                          className={`py-1.5 px-2 text-[11px] font-bold rounded-md border text-left truncate transition-all ${
                            customization.categoryStyle === style.id
                              ? 'bg-brand-primary text-brand-ink border-brand-primary-deep'
                              : 'bg-white text-brand-navy/80 border-brand-navy/15 hover:text-brand-ink'
                          }`}
                        >
                          {style.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 3: TIPOGRAFÍA & TAMAÑOS */}
        {/* ======================================================== */}
        {activeControlTab === 'typography' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-brand-navy/15">
              <h4 className="text-xs font-bold text-brand-ink uppercase tracking-wider flex items-center gap-1.5">
                <Type className="h-3.5 w-3.5 text-brand-primary-deep" /> Tipografías y Escalas
              </h4>
            </div>

            {/* TIPOGRAFÍA PRINCIPAL (TITULAR) */}
            <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-2">
              <label className="block text-xs font-bold text-brand-navy">Fuente del Titular:</label>
              {savedFont && (
                <div className="grid grid-cols-1 gap-1.5">
                  <button
                    type="button"
                    onClick={() => selectFont(savedFont)}
                    aria-pressed={customization.fontFamily === savedFont}
                    className={`p-2 rounded-md border text-left transition-all ${
                      customization.fontFamily === savedFont
                        ? 'bg-brand-primary text-brand-ink border-brand-primary-deep'
                        : 'bg-white text-brand-navy/80 border-brand-navy/15 hover:text-brand-ink'
                    }`}
                  >
                    <div className="text-xs font-bold" style={{ fontFamily: savedFont }}>
                      Fuente guardada
                    </div>
                    <div className="text-[9px] text-brand-navy/60 opacity-80">{savedFont}</div>
                  </button>
                </div>
              )}
              {FONT_GROUPS.map((group) => (
                <div key={group.category} className="space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-brand-navy/60">{group.label}</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {group.fonts.map((font) => (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() => selectFont(font.id)}
                        aria-pressed={customization.fontFamily === font.id}
                        className={`p-2 rounded-md border text-left transition-all ${
                          customization.fontFamily === font.id
                            ? 'bg-brand-primary text-brand-ink border-brand-primary-deep'
                            : 'bg-white text-brand-navy/80 border-brand-navy/15 hover:text-brand-ink'
                        }`}
                      >
                        <div className="text-xs font-bold" style={{ fontFamily: font.id }}>
                          {font.label.split('(')[0].trim()}
                        </div>
                        <div className="text-[9px] text-brand-navy/60 opacity-80">{font.label}</div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* TAMAÑO DEL TITULAR */}
            <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-2">
              <label className="block text-xs font-bold text-brand-navy">Tamaño del Titular:</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {TITLE_SIZE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => update({ titleSize: opt.id as any })}
                    className={`py-1.5 text-center text-xs font-bold rounded-md border transition-all ${
                      customization.titleSize === opt.id
                        ? 'bg-brand-primary text-brand-ink border-brand-primary-deep'
                        : 'bg-white text-brand-navy/80 border-brand-navy/15 hover:text-brand-ink'
                    }`}
                  >
                    {opt.label.split('(')[0]}
                  </button>
                ))}
              </div>
            </div>

            {/* GROSOR / PESO DEL TITULAR */}
            <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-2">
              <label className="block text-xs font-bold text-brand-navy">Grosor del Titular:</label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                {FONT_WEIGHT_OPTIONS.map((opt) => {
                  const available = !fontWeights || fontWeights.includes(Number(opt.cssWeight));
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => update({ titleWeight: opt.id as any })}
                      disabled={!available}
                      title={available ? undefined : 'No disponible en esta fuente'}
                      aria-pressed={shownTitleWeight === opt.id}
                      className={`py-1.5 text-center text-[11px] font-bold rounded-md border transition-all ${
                        shownTitleWeight === opt.id
                          ? 'bg-brand-primary text-brand-ink border-brand-primary-deep'
                          : available
                          ? 'bg-white text-brand-navy/80 border-brand-navy/15 hover:text-brand-ink'
                          : 'bg-white text-brand-navy/30 border-brand-navy/10 cursor-not-allowed'
                      }`}
                    >
                      {opt.label.split('(')[0]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* TAMAÑO Y PESO DE SUBTÍTULO & CATEGORÍA */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-2">
                <label className="block text-xs font-bold text-brand-navy">Escala de Subtítulo:</label>
                <div className="grid grid-cols-3 gap-1">
                  {SUBTITLE_SIZE_OPTIONS.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => update({ subtitleSize: s.id as any })}
                      className={`py-1 text-[10px] font-bold rounded-md border text-center ${
                        customization.subtitleSize === s.id
                          ? 'bg-brand-primary text-brand-ink border-brand-primary-deep'
                          : 'bg-white text-brand-navy/80 border-brand-navy/15'
                      }`}
                    >
                      {s.label.split('(')[0]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-2">
                <label className="block text-xs font-bold text-brand-navy">Escala de Categoría:</label>
                <div className="grid grid-cols-3 gap-1">
                  {CATEGORY_SIZE_OPTIONS.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => update({ categorySize: c.id as any })}
                      className={`py-1 text-[10px] font-bold rounded-md border text-center ${
                        customization.categorySize === c.id
                          ? 'bg-brand-primary text-brand-ink border-brand-primary-deep'
                          : 'bg-white text-brand-navy/80 border-brand-navy/15'
                      }`}
                    >
                      {c.label.split('(')[0]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* MÁS OPCIONES: TITULAR (plegado por defecto) */}
            <MoreOptionsSection
              title="Más opciones: Titular"
              description="Interlineado, espaciado, mayúsculas y cursiva del titular."
              open={showTitleOptions}
              onToggle={() => setShowTitleOptions((open) => !open)}
              canReset={hasTextAdjustmentFields(customization, 'title')}
              onReset={() => onChangeCustomization(withoutTextAdjustmentFields(customization, 'title'))}
            >
              <TextAdjustmentRows
                idPrefix="title"
                noun="del titular"
                lineHeight={validLineHeight(customization.titleLineHeight)}
                defaultLineHeight={TITLE_TEXT_DEFAULTS.lineHeight}
                onLineHeight={(value) => setTextField('titleLineHeight', value)}
                letterSpacing={validLetterSpacing(customization.titleLetterSpacing)}
                defaultLetterSpacing={TITLE_TEXT_DEFAULTS.letterSpacingEm}
                onLetterSpacing={(value) => setTextField('titleLetterSpacing', value)}
                uppercase={customization.titleUppercase === true}
                onUppercase={(checked) => setTextField('titleUppercase', checked ? true : undefined)}
                italic={titleTextStyle(customization).fontStyle === 'italic'}
                italicAvailable={titleItalicAvailable(customization)}
                onItalic={(checked) => setTextField('titleItalic', checked ? true : undefined)}
              />
            </MoreOptionsSection>

            {/* MÁS OPCIONES: BAJADA (plegado por defecto) */}
            <MoreOptionsSection
              title="Más opciones: Bajada"
              description="Interlineado, espaciado, mayúsculas y cursiva de la bajada."
              open={showSubtitleOptions}
              onToggle={() => setShowSubtitleOptions((open) => !open)}
              canReset={hasTextAdjustmentFields(customization, 'subtitle')}
              onReset={() => onChangeCustomization(withoutTextAdjustmentFields(customization, 'subtitle'))}
            >
              <TextAdjustmentRows
                idPrefix="subtitle"
                noun="de la bajada"
                lineHeight={validLineHeight(customization.subtitleLineHeight)}
                defaultLineHeight={SUBTITLE_TEXT_DEFAULTS.lineHeight}
                onLineHeight={(value) => setTextField('subtitleLineHeight', value)}
                letterSpacing={validLetterSpacing(customization.subtitleLetterSpacing)}
                defaultLetterSpacing={SUBTITLE_TEXT_DEFAULTS.letterSpacingEm}
                onLetterSpacing={(value) => setTextField('subtitleLetterSpacing', value)}
                uppercase={customization.subtitleUppercase === true}
                onUppercase={(checked) => setTextField('subtitleUppercase', checked ? true : undefined)}
                italic={shownSubtitleItalic(customization)}
                italicAvailable={subtitleItalicAvailable(customization)}
                onItalic={(checked) =>
                  // Matching the "Cursiva Elegante" style needs no field: the key is removed.
                  setTextField('subtitleItalic', checked === (customization.subtitleStyle === 'italic') ? undefined : checked)
                }
              />
            </MoreOptionsSection>

            {/* MÁS OPCIONES: CATEGORÍA (plegado por defecto) */}
            <MoreOptionsSection
              title="Más opciones: Categoría"
              description="Tipografía propia para la categoría."
              open={showCategoryOptions}
              onToggle={() => setShowCategoryOptions((open) => !open)}
              canReset={hasTextAdjustmentFields(customization, 'category')}
              onReset={() => onChangeCustomization(withoutTextAdjustmentFields(customization, 'category'))}
            >
              <div className="space-y-1.5">
                <label htmlFor="category-font" className="block text-[11px] font-bold text-brand-navy/60">
                  Fuente de la categoría:
                </label>
                <select
                  id="category-font"
                  value={categoryFont ?? ''}
                  onChange={(e) => setTextField('categoryFontFamily', e.target.value || undefined)}
                  className="w-full rounded-md border border-brand-navy/15 bg-white px-2.5 py-1.5 text-xs text-brand-ink"
                >
                  <option value="">Como hoy (según el estilo de categoría)</option>
                  {FONT_GROUPS.map((group) => (
                    <optgroup key={group.category} label={group.label}>
                      {group.fonts.map((font) => (
                        <option key={font.id} value={font.id}>
                          {font.label.split('(')[0].trim()}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            </MoreOptionsSection>

            {/* MÁS OPCIONES: LINK DEL MEDIO (plegado por defecto) */}
            <div className="bg-brand-navy/5 border border-brand-navy/15 rounded-lg">
              <button
                type="button"
                onClick={() => setShowWebsiteOptions((open) => !open)}
                aria-expanded={showWebsiteOptions}
                className="w-full flex items-center justify-between p-3 text-xs font-bold text-brand-navy cursor-pointer"
              >
                <span>Más opciones: Link del medio</span>
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showWebsiteOptions ? 'rotate-180' : ''}`} />
              </button>

              {showWebsiteOptions && (
                <div className="px-3 pb-3 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[10.5px] text-brand-navy/60">Texto del sitio web en el pie de la placa.</p>
                    <button
                      type="button"
                      onClick={() => onChangeCustomization(withoutWebsiteLinkFields(customization))}
                      disabled={!hasWebsiteFields}
                      className="flex items-center gap-1 text-[11px] font-bold text-brand-navy/60 hover:text-brand-ink cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Restablecer</span>
                    </button>
                  </div>

                  {/* Fuente */}
                  <div className="space-y-1.5">
                    <label htmlFor="website-font" className="block text-[11px] font-bold text-brand-navy/60">
                      Fuente del link:
                    </label>
                    <select
                      id="website-font"
                      value={websiteFont ?? ''}
                      onChange={(e) => selectWebsiteFont(e.target.value)}
                      className="w-full rounded-md border border-brand-navy/15 bg-white px-2.5 py-1.5 text-xs text-brand-ink"
                    >
                      <option value="">Monoespaciada (como hoy)</option>
                      {FONT_GROUPS.map((group) => (
                        <optgroup key={group.category} label={group.label}>
                          {group.fonts.map((font) => (
                            <option key={font.id} value={font.id}>
                              {font.label.split('(')[0].trim()}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>

                  {/* Tamaño */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold text-brand-navy/60">
                      <span>Tamaño del link:</span>
                      <span className="font-mono text-brand-primary-deep">{websiteSize}px</span>
                    </div>
                    <input
                      type="range"
                      min={WEBSITE_SIZE_RANGE.min}
                      max={WEBSITE_SIZE_RANGE.max}
                      step={WEBSITE_SIZE_RANGE.step}
                      value={websiteSize}
                      onChange={(e) => setWebsiteField('websiteSize', Number(e.target.value))}
                      aria-label="Tamaño del link"
                      className="w-full h-1.5 bg-brand-navy/10 rounded-full accent-brand-primary cursor-pointer"
                    />
                  </div>

                  {/* Grosor */}
                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-bold text-brand-navy/60">Grosor del link:</span>
                    <div className="grid grid-cols-4 gap-1">
                      {WEBSITE_LINK_WEIGHTS.map((weight) => {
                        const available = !websiteFontWeights || websiteFontWeights.includes(weight);
                        return (
                          <button
                            key={weight}
                            type="button"
                            onClick={() => setWebsiteField('websiteWeight', weight)}
                            disabled={!available}
                            title={available ? `${WEBSITE_WEIGHT_LABELS[weight]} (${weight})` : 'No disponible en esta fuente'}
                            aria-pressed={shownWebsiteWeight === weight}
                            className={`py-1 text-center text-[10px] font-bold rounded-md border transition-all ${
                              shownWebsiteWeight === weight
                                ? 'bg-brand-primary text-brand-ink border-brand-primary-deep'
                                : available
                                ? 'bg-white text-brand-navy/80 border-brand-navy/15 hover:text-brand-ink'
                                : 'bg-white text-brand-navy/30 border-brand-navy/10 cursor-not-allowed'
                            }`}
                          >
                            {WEBSITE_WEIGHT_LABELS[weight]}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Mayúsculas */}
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={customization.websiteUppercase !== false}
                      onChange={(e) => setWebsiteField('websiteUppercase', e.target.checked ? undefined : false)}
                      className="h-4 w-4 rounded-md border-brand-navy/15 bg-white text-brand-primary focus:ring-0"
                    />
                    <span className="text-[11px] font-bold text-brand-navy/80">Todo en mayúsculas</span>
                  </label>

                  {/* Color */}
                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-bold text-brand-navy/60">
                      Color del link{websiteColor ? ':' : ' (por defecto, blanco al 90%):'}
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={websiteColor && websiteColor.length === 7 ? websiteColor : WEBSITE_LINK_DEFAULTS.color}
                        onChange={(e) => setWebsiteField('websiteColor', e.target.value)}
                        aria-label="Color del link"
                        className="h-7 w-8 rounded-md bg-transparent cursor-pointer border border-brand-navy/15"
                      />
                      <input
                        type="text"
                        value={customization.websiteColor ?? ''}
                        placeholder={WEBSITE_LINK_DEFAULTS.color}
                        onChange={(e) => setWebsiteField('websiteColor', e.target.value || undefined)}
                        className="w-full rounded-md border border-brand-navy/15 bg-white px-2 py-1 text-xs text-brand-ink font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* MÁS OPCIONES: REDES EN LA PLACA (plegado por defecto) */}
            <MoreOptionsSection
              title="Más opciones: Redes en la placa"
              description="Cuentas del medio en el pie, con la tipografía y el color del link."
              open={showSocialOptions}
              onToggle={() => setShowSocialOptions((open) => !open)}
              canReset={hasSocialFields(customization)}
              onReset={() => onChangeCustomization(withoutSocialFields(customization))}
            >
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={socialOn}
                  onChange={(e) =>
                    onChangeCustomization(withSocialField(customization, 'showSocialHandles', e.target.checked ? true : undefined))
                  }
                  className={switchClass}
                />
                <span className="text-[11px] font-bold text-brand-navy/80">Mostrar redes</span>
              </label>

              {availableSocial.length === 0 ? (
                <p className="text-[10.5px] text-brand-navy/60">
                  No hay redes cargadas. Cargalas en Identidad › Configuración (Usuario de Instagram y Redes sociales del
                  medio).
                </p>
              ) : (
                socialOn && (
                  <>
                    <div className="space-y-1.5" role="group" aria-label="Redes a mostrar">
                      <span className="block text-[11px] font-bold text-brand-navy/60">Redes a mostrar:</span>
                      {availableSocial.map((network) => (
                        <label key={network} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={chosenSocial.includes(network)}
                            onChange={(e) =>
                              onChangeCustomization(
                                withSocialNetworkToggled(customization, availableSocial, network, e.target.checked)
                              )
                            }
                            className={switchClass}
                          />
                          <span className="text-[11px] font-bold text-brand-navy/80">
                            {SOCIAL_NETWORK_LABELS[network]}{' '}
                            <span className="font-normal text-brand-navy/60">
                              ({normalizeSocialHandle(network, rawSocialHandle(socialSource, network))})
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>

                    <OptionButtons
                      label="Estilo"
                      options={SOCIAL_STYLES}
                      labels={SOCIAL_STYLE_LABELS}
                      value={socialStyle}
                      onSelect={(value) =>
                        onChangeCustomization(
                          withSocialField(customization, 'socialStyle', value === SOCIAL_DEFAULTS.style ? undefined : value)
                        )
                      }
                    />

                    <OptionButtons
                      label="Ubicación"
                      options={SOCIAL_PLACEMENTS}
                      labels={SOCIAL_PLACEMENT_LABELS}
                      value={socialPlacement}
                      onSelect={(value) =>
                        onChangeCustomization(
                          withSocialField(
                            customization,
                            'socialPlacement',
                            value === SOCIAL_DEFAULTS.placement ? undefined : value
                          )
                        )
                      }
                    />
                  </>
                )
              )}
            </MoreOptionsSection>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 4: COLORES */}
        {/* ======================================================== */}
        {activeControlTab === 'colors' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-brand-navy/15">
              <h4 className="text-xs font-bold text-brand-ink uppercase tracking-wider flex items-center gap-1.5">
                <Palette className="h-3.5 w-3.5 text-brand-primary-deep" /> Paleta de Marca
              </h4>
            </div>

            {/* COLOR PRIMARIO DE MARCA */}
            <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-2">
              <label className="block text-xs font-bold text-brand-navy">Color Primario (Acentos & Etiquetas):</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={customization.primaryColor}
                  onChange={(e) => update({ primaryColor: e.target.value })}
                  className="h-8 w-10 rounded-md bg-transparent cursor-pointer border border-brand-navy/15"
                />
                <input
                  type="text"
                  value={customization.primaryColor}
                  onChange={(e) => update({ primaryColor: e.target.value })}
                  className="w-full rounded-md border border-brand-navy/15 bg-white px-2.5 py-1.5 text-xs text-brand-ink font-mono uppercase"
                />
              </div>

              {/* Quick Swatches */}
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 pt-2 border-t border-brand-navy/15">
                {PRESET_COLOR_SWATCHES.map((swatch) => (
                  <button
                    key={swatch.hex}
                    onClick={() => update({ primaryColor: swatch.hex, lineColor: swatch.hex })}
                    className="h-6 rounded-md border border-brand-ink/10 transition-transform hover:scale-105"
                    style={{ backgroundColor: swatch.hex }}
                    title={swatch.name}
                  />
                ))}
              </div>
            </div>

            {/* COLOR SECUNDARIO / FONDO DEL PANEL */}
            <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-2">
              <label className="block text-xs font-bold text-brand-navy">Color Secundario / Fondo del Panel:</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={customization.secondaryColor}
                  onChange={(e) => update({ secondaryColor: e.target.value })}
                  className="h-8 w-10 rounded-md bg-transparent cursor-pointer border border-brand-navy/15"
                />
                <input
                  type="text"
                  value={customization.secondaryColor}
                  onChange={(e) => update({ secondaryColor: e.target.value })}
                  className="w-full rounded-md border border-brand-navy/15 bg-white px-2.5 py-1.5 text-xs text-brand-ink font-mono uppercase"
                />
              </div>
            </div>

            {/* COLOR DEL TITULAR & SUBTÍTULO */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-2">
                <label className="block text-xs font-bold text-brand-navy">Color del Titular:</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={customization.titleColor || '#ffffff'}
                    onChange={(e) => update({ titleColor: e.target.value })}
                    className="h-7 w-8 rounded-md bg-transparent cursor-pointer border border-brand-navy/15"
                  />
                  <input
                    type="text"
                    value={customization.titleColor || '#ffffff'}
                    onChange={(e) => update({ titleColor: e.target.value })}
                    className="w-full rounded-md border border-brand-navy/15 bg-white px-2 py-1 text-xs text-brand-ink font-mono"
                  />
                </div>
              </div>

              <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-2">
                <label className="block text-xs font-bold text-brand-navy">Color de la Bajada:</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={customization.subtitleColor || '#e2e8f0'}
                    onChange={(e) => update({ subtitleColor: e.target.value })}
                    className="h-7 w-8 rounded-md bg-transparent cursor-pointer border border-brand-navy/15"
                  />
                  <input
                    type="text"
                    value={customization.subtitleColor || '#e2e8f0'}
                    onChange={(e) => update({ subtitleColor: e.target.value })}
                    className="w-full rounded-md border border-brand-navy/15 bg-white px-2 py-1 text-xs text-brand-ink font-mono"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 5: LOGOTIPO */}
        {/* ======================================================== */}
        {activeControlTab === 'logo' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-brand-navy/15">
              <h4 className="text-xs font-bold text-brand-ink uppercase tracking-wider flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-brand-primary-deep" /> Logotipo del Medio
              </h4>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={customization.showLogo !== false}
                  onChange={(e) => update({ showLogo: e.target.checked })}
                  className="h-4 w-4 rounded-md border-brand-navy/15 bg-white text-brand-primary focus:ring-0"
                />
                <span className="text-[11px] font-bold text-brand-navy/80">Mostrar Logo</span>
              </label>
            </div>

            {/* UPLOAD LOGO BUTTON */}
            {onUploadLogo && (
              <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg">
                <label className="flex items-center justify-center gap-2 py-2 px-3 bg-brand-primary hover:bg-brand-primary-hover text-brand-ink text-xs font-bold rounded-md cursor-pointer transition-colors">
                  <Upload className="h-4 w-4" />
                  <span>Subir Logo Personalizado</span>
                  <input type="file" accept="image/*" onChange={onUploadLogo} className="hidden" />
                </label>
              </div>
            )}

            {/* POSICIÓN DEL LOGO */}
            <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-2">
              <label className="block text-xs font-bold text-brand-navy">Ubicación del Logo:</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {LOGO_POSITION_OPTIONS.map((pos) => (
                  <button
                    key={pos.id}
                    onClick={() => update({ logoPosition: pos.id as any })}
                    className={`py-2 px-2.5 text-xs font-bold rounded-md border text-center transition-all ${
                      customization.logoPosition === pos.id
                        ? 'bg-brand-primary text-brand-ink border-brand-primary-deep'
                        : 'bg-white text-brand-navy/80 border-brand-navy/15 hover:text-brand-ink'
                    }`}
                  >
                    {pos.label}
                  </button>
                ))}
              </div>
            </div>

            {/* ESCALA / TAMAÑO DEL LOGO */}
            <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-2">
              <label className="block text-xs font-bold text-brand-navy">Tamaño del Logo:</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {LOGO_SIZE_OPTIONS.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => update({ logoSize: s.id as any })}
                    className={`py-1.5 text-xs font-bold rounded-md border text-center transition-all ${
                      customization.logoSize === s.id
                        ? 'bg-brand-primary text-brand-ink border-brand-primary-deep'
                        : 'bg-white text-brand-navy/80 border-brand-navy/15 hover:text-brand-ink'
                    }`}
                  >
                    {s.label.split('(')[0]}
                  </button>
                ))}
              </div>
            </div>

            {/* OPACIDAD DEL LOGO */}
            <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-brand-navy">
                <span>Opacidad del Logotipo:</span>
                <span className="font-mono text-brand-primary-deep">{customization.logoOpacity ?? 100}%</span>
              </div>
              <input
                type="range"
                min="50"
                max="100"
                step="5"
                value={customization.logoOpacity ?? 100}
                onChange={(e) => update({ logoOpacity: Number(e.target.value) })}
                className="w-full h-1.5 bg-brand-navy/10 rounded-full accent-brand-primary cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 6: IMAGEN & FONDO */}
        {/* ======================================================== */}
        {activeControlTab === 'image' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-brand-navy/15">
              <h4 className="text-xs font-bold text-brand-ink uppercase tracking-wider flex items-center gap-1.5">
                <ImageIcon className="h-3.5 w-3.5 text-brand-primary-deep" /> Imagen & Encuadre
              </h4>
              {onResetImageTransform && (
                <button
                  onClick={onResetImageTransform}
                  className="flex items-center gap-1 text-[11px] font-bold text-brand-navy/60 hover:text-brand-ink cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Restablecer</span>
                </button>
              )}
            </div>

            {/* UPLOAD IMAGE BUTTON */}
            {onUploadImage && (
              <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-2">
                <label className="flex items-center justify-center gap-2 py-2.5 px-3 bg-brand-primary hover:bg-brand-primary-hover text-brand-ink text-xs font-bold rounded-md cursor-pointer transition-colors">
                  <Upload className="h-4 w-4" />
                  <span>Subir Imagen de la Noticia</span>
                  <input type="file" accept="image/*" onChange={onUploadImage} className="hidden" />
                </label>
                <p className="text-[10px] text-center text-brand-navy/60 font-normal">
                  La imagen siempre cubre todo el cuadro. Arrastrala en la vista previa para encuadrarla.
                </p>
              </div>
            )}

            {/* ZOOM SLIDER (100% to 300%) */}
            {onChangeImageZoom && (
              <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-brand-navy">
                  <span className="flex items-center gap-1.5">
                    <ZoomIn className="h-3.5 w-3.5 text-brand-primary-deep" /> Zoom de la Imagen:
                  </span>
                  <span className="font-mono text-brand-primary-deep">{imageZoom}%</span>
                </div>
                <input
                  type="range"
                  min="100"
                  max="300"
                  step="5"
                  value={imageZoom}
                  onChange={(e) => onChangeImageZoom(Number(e.target.value))}
                  className="w-full h-1.5 bg-brand-navy/10 rounded-full accent-brand-primary cursor-pointer"
                />
              </div>
            )}

            {/* PAN X / PAN Y CONTROLS */}
            {onChangeImageOffsetX && onChangeImageOffsetY && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-brand-navy">
                    <span className="flex items-center gap-1">
                      <MoveHorizontal className="h-3 w-3 text-brand-primary-deep" /> Pan Horizontal:
                    </span>
                    <span className="font-mono text-brand-primary-deep">{imageOffsetX}%</span>
                  </div>
                  <input
                    type="range"
                    min="-100"
                    max="100"
                    step="1"
                    value={imageOffsetX}
                    onChange={(e) => onChangeImageOffsetX(Number(e.target.value))}
                    className="w-full h-1.5 bg-brand-navy/10 rounded-full accent-brand-primary cursor-pointer"
                  />
                </div>

                <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-brand-navy">
                    <span className="flex items-center gap-1">
                      <MoveVertical className="h-3 w-3 text-brand-primary-deep" /> Pan Vertical:
                    </span>
                    <span className="font-mono text-brand-primary-deep">{imageOffsetY}%</span>
                  </div>
                  <input
                    type="range"
                    min="-100"
                    max="100"
                    step="1"
                    value={imageOffsetY}
                    onChange={(e) => onChangeImageOffsetY(Number(e.target.value))}
                    className="w-full h-1.5 bg-brand-navy/10 rounded-full accent-brand-primary cursor-pointer"
                  />
                </div>
              </div>
            )}

            {/* OVERLAY CONFIGURATION */}
            <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-3">
              <label className="block text-xs font-bold text-brand-navy">Estilo de Degradado / Overlay:</label>
              <div className="grid grid-cols-2 gap-1.5">
                {OVERLAY_STYLE_OPTIONS.map((style) => (
                  <button
                    key={style.id}
                    onClick={() => update({ overlayStyle: style.id as any })}
                    className={`py-1.5 px-2 text-[11px] font-bold rounded-md border text-left truncate transition-all ${
                      customization.overlayStyle === style.id
                        ? 'bg-brand-primary text-brand-ink border-brand-primary-deep'
                        : 'bg-white text-brand-navy/80 border-brand-navy/15 hover:text-brand-ink'
                    }`}
                  >
                    {style.label}
                  </button>
                ))}
              </div>

              {/* Overlay Intensity */}
              {customization.overlayStyle !== 'none' && (
                <div className="space-y-1.5 pt-2 border-t border-brand-navy/15">
                  <div className="flex items-center justify-between text-xs font-bold text-brand-navy">
                    <span>Intensidad de Oscurecimiento:</span>
                    <span className="font-mono text-brand-primary-deep">{customization.overlayIntensity ?? 80}%</span>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="100"
                    step="5"
                    value={customization.overlayIntensity ?? 80}
                    onChange={(e) => update({ overlayIntensity: Number(e.target.value) })}
                    className="w-full h-1.5 bg-brand-navy/10 rounded-full accent-brand-primary cursor-pointer"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {activeControlTab === 'strip' && stripSwitch && <BrandStripSwitch {...stripSwitch} />}

        {/* ======================================================== */}
        {/* TAB 7: COMPOSICIÓN & ESTRUCTURA (REEMPLAZO DE EFECTOS) */}
        {/* ======================================================== */}
        {activeControlTab === 'composition' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-brand-navy/15">
              <h4 className="text-xs font-bold text-brand-ink uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-brand-primary-deep" /> Composición y Estructura
              </h4>
            </div>

            {/* POSICIÓN DEL CONTENIDO */}
            <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-2">
              <label className="block text-xs font-bold text-brand-navy">Ubicación del Bloque de Texto:</label>
              <div className="grid grid-cols-3 gap-1.5">
                {COMPOSITION_POSITION_OPTIONS.map((pos) => (
                  <button
                    key={pos.id}
                    onClick={() => update({ contentPosition: pos.id as any })}
                    className={`py-1.5 text-xs font-bold rounded-md border text-center transition-all ${
                      (customization.contentPosition || 'bottom') === pos.id
                        ? 'bg-brand-primary text-brand-ink border-brand-primary-deep'
                        : 'bg-white text-brand-navy/80 border-brand-navy/15 hover:text-brand-ink'
                    }`}
                  >
                    {pos.label}
                  </button>
                ))}
              </div>
            </div>

            {/* RELLENO / PADDING INTERNO */}
            <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-brand-navy">
                <span>Espaciado Interno (Padding):</span>
                <span className="font-mono text-brand-primary-deep">{customization.panelPadding ?? 24}px</span>
              </div>
              <input
                type="range"
                min="12"
                max="40"
                step="2"
                value={customization.panelPadding ?? 24}
                onChange={(e) => update({ panelPadding: Number(e.target.value) })}
                className="w-full h-1.5 bg-brand-navy/10 rounded-full accent-brand-primary cursor-pointer"
              />
            </div>

            {/* FONDO DEL PANEL EDITORIAL */}
            <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-3">
              <label className="block text-xs font-bold text-brand-navy">Fondo del Panel de Contenido:</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {[
                  { id: 'translucent', label: 'Translúcido' },
                  { id: 'solid', label: 'Sólido' },
                  { id: 'gradient', label: 'Degradado' },
                  { id: 'none', label: 'Ninguno' },
                ].map((bg) => (
                  <button
                    key={bg.id}
                    onClick={() => update({ panelBackgroundType: bg.id as any })}
                    className={`py-1.5 text-xs font-bold rounded-md border text-center transition-all ${
                      (customization.panelBackgroundType || 'translucent') === bg.id
                        ? 'bg-brand-primary text-brand-ink border-brand-primary-deep'
                        : 'bg-white text-brand-navy/80 border-brand-navy/15 hover:text-brand-ink'
                    }`}
                  >
                    {bg.label}
                  </button>
                ))}
              </div>

              {customization.panelBackgroundType !== 'none' && (
                <div className="space-y-1.5 pt-2 border-t border-brand-navy/15">
                  <div className="flex items-center justify-between text-xs font-bold text-brand-navy">
                    <span>Opacidad del Panel:</span>
                    <span className="font-mono text-brand-primary-deep">{customization.panelOpacity ?? 90}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={customization.panelOpacity ?? 90}
                    onChange={(e) => update({ panelOpacity: Number(e.target.value) })}
                    className="w-full h-1.5 bg-brand-navy/10 rounded-full accent-brand-primary cursor-pointer"
                  />
                </div>
              )}
            </div>

            {/* LÍNEA DIVISORIA DECORATIVA */}
            <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-brand-navy">Línea Divisoria Decorativa:</label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customization.showDividerLine}
                    onChange={(e) => update({ showDividerLine: e.target.checked })}
                    className="h-4 w-4 rounded-md border-brand-navy/15 bg-white text-brand-primary focus:ring-0"
                  />
                  <span className="text-[11px] font-bold text-brand-navy/80">Mostrar</span>
                </label>
              </div>

              {customization.showDividerLine && (
                <div className="space-y-2 pt-2 border-t border-brand-navy/15">
                  <div className="flex items-center justify-between text-xs font-bold text-brand-navy">
                    <span>Grosor de la Línea:</span>
                    <span className="font-mono text-brand-primary-deep">{customization.dividerLineThickness ?? 3}px</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="6"
                    step="1"
                    value={customization.dividerLineThickness ?? 3}
                    onChange={(e) => update({ dividerLineThickness: Number(e.target.value) })}
                    className="w-full h-1.5 bg-brand-navy/10 rounded-full accent-brand-primary cursor-pointer"
                  />
                  <OptionButtons
                    label="Estilo de la línea"
                    options={LINE_STYLES}
                    labels={LINE_STYLE_LABELS}
                    value={graphic.lineStyle}
                    // 'solid' is today's look: no field is stored for it.
                    onSelect={(style) => setGraphicField('dividerLineStyle', style === 'solid' ? undefined : style)}
                  />
                </div>
              )}
            </div>

            {/* BARRA DE ACENTO VERTICAL */}
            <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-brand-navy">Barra de acento:</span>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customization.showAccentBar === true}
                    onChange={(e) => setGraphicField('showAccentBar', e.target.checked ? true : undefined)}
                    aria-label="Mostrar barra de acento"
                    className={switchClass}
                  />
                  <span className="text-[11px] font-bold text-brand-navy/80">Mostrar</span>
                </label>
              </div>
              {customization.showAccentBar === true && (
                <div className="space-y-2 pt-2 border-t border-brand-navy/15">
                  <p className="text-[10.5px] text-brand-navy/60">
                    Barra vertical al costado del texto (a la derecha si el titular está alineado a la derecha).
                  </p>
                  <div className="flex items-center justify-between text-xs font-bold text-brand-navy">
                    <label htmlFor="accent-bar-width">Grosor de la barra:</label>
                    <span className="font-mono text-brand-primary-deep">{graphic.accentBarWidth}px</span>
                  </div>
                  <input
                    id="accent-bar-width"
                    type="range"
                    min={ACCENT_BAR_RANGE.min}
                    max={ACCENT_BAR_RANGE.max}
                    step={ACCENT_BAR_RANGE.step}
                    value={graphic.accentBarWidth}
                    onChange={(e) => setGraphicField('accentBarWidth', Number(e.target.value))}
                    className={rangeClass}
                  />
                </div>
              )}
            </div>

            {/* MARCO DE LA PLACA */}
            <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-brand-navy">Marco de la placa:</span>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customization.showFrame === true}
                    onChange={(e) => setGraphicField('showFrame', e.target.checked ? true : undefined)}
                    aria-label="Mostrar marco de la placa"
                    className={switchClass}
                  />
                  <span className="text-[11px] font-bold text-brand-navy/80">Mostrar</span>
                </label>
              </div>
              {customization.showFrame === true && (
                <div className="space-y-2 pt-2 border-t border-brand-navy/15">
                  <p className="text-[10.5px] text-brand-navy/60">
                    Borde alrededor de toda la placa; el contenido se corre hacia adentro para que nada quede tapado.
                  </p>
                  <div className="flex items-center justify-between text-xs font-bold text-brand-navy">
                    <label htmlFor="frame-width">Grosor del marco:</label>
                    <span className="font-mono text-brand-primary-deep">{graphic.frameWidth}px</span>
                  </div>
                  <input
                    id="frame-width"
                    type="range"
                    min={FRAME_RANGE.min}
                    max={FRAME_RANGE.max}
                    step={FRAME_RANGE.step}
                    value={graphic.frameWidth}
                    onChange={(e) => setGraphicField('frameWidth', Number(e.target.value))}
                    className={rangeClass}
                  />
                </div>
              )}
            </div>

            {/* ETIQUETA DESTACADA (BADGE) */}
            <div className="bg-brand-navy/5 p-3 border border-brand-navy/15 rounded-lg space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-brand-navy">Etiqueta destacada:</span>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customization.showTag === true}
                    onChange={(e) => setGraphicField('showTag', e.target.checked ? true : undefined)}
                    aria-label="Mostrar etiqueta destacada"
                    className={switchClass}
                  />
                  <span className="text-[11px] font-bold text-brand-navy/80">Mostrar</span>
                </label>
              </div>
              {customization.showTag === true && (
                <div className="space-y-2 pt-2 border-t border-brand-navy/15">
                  <label htmlFor="tag-text" className="block text-[11px] font-bold text-brand-navy/60">
                    Texto de la etiqueta (arriba de la categoría, hasta {TAG_MAX_LENGTH} caracteres):
                  </label>
                  <input
                    id="tag-text"
                    type="text"
                    maxLength={TAG_MAX_LENGTH}
                    // Unset shows the suggestion; an emptied field is stored as '' so it stays empty (no tag).
                    value={typeof customization.tagText === 'string' ? customization.tagText : graphic.tagText}
                    onChange={(e) => setGraphicField('tagText', e.target.value)}
                    aria-describedby={graphic.tagText ? undefined : 'tag-text-hint'}
                    className="w-full rounded-md border border-brand-navy/15 bg-white px-2.5 py-1.5 text-xs text-brand-ink focus:border-brand-primary focus:outline-hidden"
                  />
                  {!graphic.tagText && (
                    <p id="tag-text-hint" className="text-[10.5px] text-brand-navy/60">
                      Sin texto no se muestra la etiqueta.
                    </p>
                  )}
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Textos sugeridos">
                    {TAG_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setGraphicField('tagText', preset)}
                        aria-pressed={graphic.tagText === preset}
                        className={`py-1 px-2.5 text-[11px] font-bold rounded-md border transition-all ${
                          graphic.tagText === preset
                            ? 'bg-brand-primary text-brand-ink border-brand-primary-deep'
                            : 'bg-white text-brand-navy/80 border-brand-navy/15 hover:text-brand-ink'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  <OptionalColorRow
                    label="Color de la etiqueta"
                    value={customization.tagColor}
                    shown={graphic.tagColor}
                    placeholder={customization.primaryColor}
                    onChange={(value) => setGraphicField('tagColor', value)}
                  />
                </div>
              )}
            </div>

            {/* MÁS OPCIONES: ELEMENTOS GRÁFICOS (plegado por defecto) */}
            <MoreOptionsSection
              title="Más opciones: Elementos gráficos"
              description="Largo y posición de la línea y colores de la barra y del marco. «Restablecer» deja la línea como antes y quita barra, marco y etiqueta."
              open={showGraphicOptions}
              onToggle={() => setShowGraphicOptions((open) => !open)}
              canReset={hasGraphicFields(customization)}
              onReset={() => onChangeCustomization(withoutGraphicFields(customization))}
            >
              {customization.showDividerLine ? (
                <>
                  <OptionButtons
                    label="Largo de la línea"
                    options={LINE_LENGTHS}
                    labels={LINE_LENGTH_LABELS}
                    value={graphic.lineLength}
                    onSelect={(length) => setGraphicField('dividerLineLength', length === 'short' ? undefined : length)}
                  />
                  <OptionButtons
                    label="Posición de la línea"
                    options={LINE_POSITIONS}
                    labels={LINE_POSITION_LABELS}
                    value={graphic.linePosition}
                    onSelect={(position) =>
                      setGraphicField('dividerLinePosition', position === 'above-title' ? undefined : position)
                    }
                  />
                </>
              ) : (
                <p className="text-[10.5px] text-brand-navy/60">Activá la línea divisoria para elegir su largo y posición.</p>
              )}
              {customization.showAccentBar === true && (
                <OptionalColorRow
                  label="Color de la barra"
                  value={customization.accentBarColor}
                  shown={graphic.accentBarColor}
                  placeholder={customization.primaryColor}
                  onChange={(value) => setGraphicField('accentBarColor', value)}
                />
              )}
              {customization.showFrame === true && (
                <OptionalColorRow
                  label="Color del marco"
                  value={customization.frameColor}
                  shown={graphic.frameColor}
                  placeholder={customization.primaryColor}
                  onChange={(value) => setGraphicField('frameColor', value)}
                />
              )}
            </MoreOptionsSection>
          </div>
        )}
      </div>
    </div>
  );
};
