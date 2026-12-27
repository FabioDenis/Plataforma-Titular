import type { BrandStripFields } from '../utils/brandStrip';
import type { FontOption } from '../utils/fonts';

export type HermesCardFormat = 'instagram-feed' | 'instagram-story' | 'facebook-feed' | 'square-post';

export interface HermesFormatConfig {
  id: HermesCardFormat;
  name: string;
  shortName: string;
  network: 'Instagram' | 'Facebook' | 'General';
  aspectRatio: string; // '4/5', '9/16', '1/1'
  aspectRatioClass: string;
  width: number;
  height: number;
  label: string;
  resolutionLabel: string;
  ratioLabel: string;
  badgeText: string;
  isStory?: boolean;
}

export const HERMES_CARD_FORMATS: HermesFormatConfig[] = [
  {
    id: 'instagram-feed',
    name: 'Instagram Feed',
    shortName: 'IG Feed',
    network: 'Instagram',
    aspectRatio: '4/5',
    aspectRatioClass: 'aspect-[4/5]',
    width: 1080,
    height: 1350,
    label: 'Instagram Feed (1080 × 1350 • 4:5)',
    resolutionLabel: '1080 × 1350 px',
    ratioLabel: '4:5',
    badgeText: '4:5 Feed',
  },
  {
    id: 'instagram-story',
    name: 'Instagram Story',
    shortName: 'IG Story',
    network: 'Instagram',
    aspectRatio: '9/16',
    aspectRatioClass: 'aspect-[9/16]',
    width: 1080,
    height: 1920,
    label: 'Instagram Story (1080 × 1920 • 9:16)',
    resolutionLabel: '1080 × 1920 px',
    ratioLabel: '9:16',
    badgeText: '9:16 Story',
    isStory: true,
  },
  {
    id: 'facebook-feed',
    name: 'Facebook Feed',
    shortName: 'FB Feed',
    network: 'Facebook',
    aspectRatio: '4/5',
    aspectRatioClass: 'aspect-[4/5]',
    width: 1080,
    height: 1350,
    label: 'Facebook Feed (1080 × 1350 • 4:5)',
    resolutionLabel: '1080 × 1350 px',
    ratioLabel: '4:5',
    badgeText: '4:5 Feed',
  },
  {
    id: 'square-post',
    name: 'Post Cuadrado',
    shortName: 'Cuadrado',
    network: 'General',
    aspectRatio: '1/1',
    aspectRatioClass: 'aspect-square',
    width: 1080,
    height: 1080,
    label: 'Post Cuadrado (1080 × 1080 • 1:1)',
    resolutionLabel: '1080 × 1080 px',
    ratioLabel: '1:1',
    badgeText: '1:1 Cuadrado',
  },
];

export interface HermesTemplateCustomization extends BrandStripFields {
  // Colores Principales
  primaryColor: string; // Color primario de marca (acentos, botones, etiquetas, líneas)
  secondaryColor: string; // Color secundario / fondo del panel
  titleColor?: string; // Color del titular (por defecto blanco o acorde al contraste)
  subtitleColor?: string; // Color de la bajada
  categoryColor?: string; // Color del texto de categoría
  lineColor?: string; // Color de línea divisoria

  // Tipografía & Titular
  fontFamily: string; // Tipografía principal
  secondaryFontFamily: string; // Tipografía secundaria
  titleSize: 'small' | 'medium' | 'large' | 'xlarge';
  titleWeight: 'normal' | 'semibold' | 'bold' | 'extrabold' | 'black';
  titleAlign: 'left' | 'center' | 'right';

  // Ajustes de texto opcionales ("Más opciones" en Tipografía). Sin valor se ven como siempre:
  // titular interlineado 1.18, espaciado -0.025em, sin mayúsculas, sin cursiva; bajada interlineado 1.375,
  // espaciado 0, sin mayúsculas, cursiva solo con subtitleStyle 'italic'. Ver src/utils/textAdjustments.ts.
  titleLineHeight?: number; // 0.8 - 2.0 (paso 0.05), sin unidad
  titleLetterSpacing?: number; // -0.05 - 0.3 em (paso 0.01)
  titleUppercase?: boolean;
  titleItalic?: boolean; // solo si la fuente tiene cara cursiva cargada para ese peso
  subtitleLineHeight?: number; // 0.8 - 2.0
  subtitleLetterSpacing?: number; // -0.05 - 0.3 em
  subtitleUppercase?: boolean;
  subtitleItalic?: boolean; // false quita la cursiva de subtitleStyle 'italic'
  categoryFontFamily?: string; // id de AVAILABLE_FONTS; sin valor = fuente de hoy de la categoría

  // Palabras resaltadas del titular y la bajada (marcadas en el texto como [[palabras]]). Opcionales:
  // sin valor, estilo 'color' con el primaryColor. Sin marcadores en el texto nada cambia.
  // Ver src/utils/highlight.ts.
  highlightStyle?: 'color' | 'marker' | 'underline';
  highlightColor?: string; // hex

  // Link del medio (websiteText del pie). Opcionales: sin valor se ve como siempre
  // (monoespaciada 9.5px, peso 500, mayúsculas, blanco al 90%). Ver src/utils/websiteLinkStyle.ts.
  websiteFontFamily?: string; // id de AVAILABLE_FONTS
  websiteSize?: number; // 7 - 16px
  websiteWeight?: number; // 300 - 900
  websiteUppercase?: boolean; // por defecto true
  websiteColor?: string; // hex

  // Contenido: Categoría / Sección
  showCategory: boolean;
  categorySize: 'small' | 'medium' | 'large';
  categoryWeight: 'normal' | 'semibold' | 'bold' | 'extrabold';
  categoryAlign: 'left' | 'center' | 'right';
  categoryStyle: 'badge' | 'underline' | 'simple' | 'upper-tag';

  // Contenido: Subtítulo / Bajada
  showSubtitle: boolean;
  subtitleSize: 'small' | 'medium' | 'large';
  subtitleWeight: 'normal' | 'semibold' | 'bold';
  subtitleAlign: 'left' | 'center' | 'right';
  subtitleStyle: 'classic' | 'italic' | 'border-accent' | 'highlight';

  // Logotipo
  showLogo?: boolean;
  logoPosition: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'stack';
  logoSize: 'small' | 'medium' | 'large' | 'xlarge';
  logoOpacity: number; // 50 to 100

  // Fondo & Overlay sobre la Imagen
  overlayStyle: 'gradient-bottom' | 'gradient-dark' | 'soft' | 'vignette' | 'solid-translucent' | 'none';
  overlayIntensity: number; // 0 to 100
  overlayTone?: 'black' | 'blue' | 'red' | 'custom';
  customOverlayColor?: string;

  // Composición & Estructura (Reemplazo de Efectos)
  contentPosition: 'bottom' | 'center' | 'full';
  panelPadding: number; // 12 - 40px
  panelBackgroundType: 'solid' | 'gradient' | 'translucent' | 'none';
  panelOpacity: number; // 0 - 100%
  showDividerLine: boolean;
  dividerLineThickness: number; // 1 - 6px

  // Elementos gráficos opcionales (Composición). Sin valor la placa se ve como siempre: línea sólida
  // corta (48px) arriba del titular y sin barra, marco ni etiqueta. Ver src/utils/graphicElements.ts.
  dividerLineStyle?: 'solid' | 'double' | 'dotted';
  dividerLineLength?: 'short' | 'medium' | 'full'; // 48px, 40%, ancho completo
  dividerLinePosition?: 'above-title' | 'below-title' | 'above-footer';
  showAccentBar?: boolean;
  accentBarWidth?: number; // 2 - 12px, por defecto 4
  accentBarColor?: string; // hex, por defecto primaryColor
  showFrame?: boolean;
  frameWidth?: number; // 2 - 24px, por defecto 6
  frameColor?: string; // hex, por defecto primaryColor
  showTag?: boolean;
  tagText?: string; // hasta 24 caracteres; sin valor "ÚLTIMO MOMENTO"; vacío = sin etiqueta
  tagColor?: string; // hex, por defecto primaryColor

  // Redes del medio en el pie (cuentas de la identidad). Opcionales: sin valor no se muestran y el pie se ve
  // como siempre. Ver src/utils/socialHandles.ts.
  showSocialHandles?: boolean; // por defecto false
  socialNetworks?: Array<'instagram' | 'facebook' | 'x' | 'tiktok' | 'youtube' | 'whatsapp'>; // sin valor = todas las cargadas
  socialStyle?: 'icon-handle' | 'icon-only'; // por defecto 'icon-handle'
  socialPlacement?: 'footer' | 'beside-link'; // por defecto 'footer' (fila propia en el pie)

  // Alineación general fallback
  textAlign: 'left' | 'center' | 'right';
}

export interface HermesOfficialTemplate {
  id: 'hermes-editorial' | 'hermes-breaking' | 'hermes-minimal' | 'hermes-magazine';
  name: string;
  tagline: string;
  description: string;
  idealFor: string;
  badgeText: string;
  badgeBg: string;
  layoutArchetype: 'editorial-clasico' | 'tv-news' | 'minimal' | 'editorial-clean';
  defaultCustomization: HermesTemplateCustomization;
}

export const HERMES_OFFICIAL_TEMPLATES: HermesOfficialTemplate[] = [
  {
    id: 'hermes-editorial',
    name: 'Noticia general',
    tagline: 'Limpio, sobrio y periodístico',
    description: 'Para las publicaciones habituales del medio.',
    idealFor: 'Noticias generales, política, actualidad e informes especiales',
    badgeText: 'Prensa General',
    badgeBg: '#2563eb',
    layoutArchetype: 'editorial-clasico',
    defaultCustomization: {
      primaryColor: '#2563eb',
      secondaryColor: '#0f172a',
      titleColor: '#ffffff',
      subtitleColor: '#e2e8f0',
      categoryColor: '#ffffff',
      lineColor: '#2563eb',
      fontFamily: "'Montserrat', sans-serif",
      secondaryFontFamily: "'Inter', sans-serif",
      titleSize: 'large',
      titleWeight: 'extrabold',
      titleAlign: 'left',
      showCategory: true,
      categorySize: 'medium',
      categoryWeight: 'extrabold',
      categoryAlign: 'left',
      categoryStyle: 'badge',
      showSubtitle: true,
      subtitleSize: 'medium',
      subtitleWeight: 'normal',
      subtitleAlign: 'left',
      subtitleStyle: 'classic',
      showLogo: true,
      logoPosition: 'top-left',
      logoSize: 'medium',
      logoOpacity: 100,
      overlayStyle: 'gradient-bottom',
      overlayIntensity: 85,
      overlayTone: 'black',
      contentPosition: 'bottom',
      panelPadding: 24,
      panelBackgroundType: 'translucent',
      panelOpacity: 90,
      showDividerLine: true,
      dividerLineThickness: 3,
      textAlign: 'left',
    },
  },
  {
    id: 'hermes-breaking',
    name: 'Último momento',
    tagline: 'Alto impacto y urgencia',
    description: 'Para noticias urgentes y acontecimientos en desarrollo.',
    idealFor: 'Último momento, alertas informativas, sucesos y noticias urgentes',
    badgeText: 'Urgente',
    badgeBg: '#dc2626',
    layoutArchetype: 'tv-news',
    defaultCustomization: {
      primaryColor: '#dc2626',
      secondaryColor: '#111827',
      titleColor: '#ffffff',
      subtitleColor: '#fecaca',
      categoryColor: '#ffffff',
      lineColor: '#dc2626',
      fontFamily: "'Montserrat', sans-serif",
      secondaryFontFamily: "'Inter', sans-serif",
      titleSize: 'xlarge',
      titleWeight: 'black',
      titleAlign: 'left',
      showCategory: true,
      categorySize: 'large',
      categoryWeight: 'extrabold',
      categoryAlign: 'left',
      categoryStyle: 'badge',
      showSubtitle: true,
      subtitleSize: 'medium',
      subtitleWeight: 'bold',
      subtitleAlign: 'left',
      subtitleStyle: 'highlight',
      showLogo: true,
      logoPosition: 'top-right',
      logoSize: 'medium',
      logoOpacity: 100,
      overlayStyle: 'gradient-dark',
      overlayIntensity: 90,
      overlayTone: 'black',
      contentPosition: 'bottom',
      panelPadding: 24,
      panelBackgroundType: 'solid',
      panelOpacity: 95,
      showDividerLine: true,
      dividerLineThickness: 4,
      textAlign: 'left',
    },
  },
  {
    id: 'hermes-minimal',
    name: 'Noticia breve',
    tagline: 'Elegante, sobrio y espacioso',
    description: 'Para novedades rápidas y mensajes concretos.',
    idealFor: 'Cultura, opinión, tendencias, economía y comunicación corporativa',
    badgeText: 'Breve',
    badgeBg: '#475569',
    layoutArchetype: 'minimal',
    defaultCustomization: {
      primaryColor: '#3b82f6',
      secondaryColor: '#090d16',
      titleColor: '#ffffff',
      subtitleColor: '#cbd5e1',
      categoryColor: '#93c5fd',
      lineColor: '#3b82f6',
      fontFamily: "'Inter', sans-serif",
      secondaryFontFamily: "'Inter', sans-serif",
      titleSize: 'medium',
      titleWeight: 'bold',
      titleAlign: 'left',
      showCategory: true,
      categorySize: 'small',
      categoryWeight: 'semibold',
      categoryAlign: 'left',
      categoryStyle: 'simple',
      showSubtitle: true,
      subtitleSize: 'small',
      subtitleWeight: 'normal',
      subtitleAlign: 'left',
      subtitleStyle: 'italic',
      showLogo: true,
      logoPosition: 'top-left',
      logoSize: 'small',
      logoOpacity: 85,
      overlayStyle: 'soft',
      overlayIntensity: 65,
      overlayTone: 'black',
      contentPosition: 'bottom',
      panelPadding: 20,
      panelBackgroundType: 'translucent',
      panelOpacity: 80,
      showDividerLine: false,
      dividerLineThickness: 2,
      textAlign: 'left',
    },
  },
  {
    id: 'hermes-magazine',
    name: 'Noticia destacada',
    tagline: 'Premium, refinado y editorial',
    description: 'Para contenidos principales con mayor impacto visual.',
    idealFor: 'Notas especiales, crónicas, entrevistas de fondo y suplementos',
    badgeText: 'Destacada',
    badgeBg: '#d97706',
    layoutArchetype: 'editorial-clean',
    defaultCustomization: {
      primaryColor: '#d97706',
      secondaryColor: '#1e293b',
      titleColor: '#ffffff',
      subtitleColor: '#fef3c7',
      categoryColor: '#ffffff',
      lineColor: '#d97706',
      fontFamily: "'Merriweather', serif",
      secondaryFontFamily: "'Inter', sans-serif",
      titleSize: 'large',
      titleWeight: 'bold',
      titleAlign: 'left',
      showCategory: true,
      categorySize: 'medium',
      categoryWeight: 'extrabold',
      categoryAlign: 'left',
      categoryStyle: 'underline',
      showSubtitle: true,
      subtitleSize: 'medium',
      subtitleWeight: 'normal',
      subtitleAlign: 'left',
      subtitleStyle: 'border-accent',
      showLogo: true,
      logoPosition: 'bottom-right',
      logoSize: 'medium',
      logoOpacity: 100,
      overlayStyle: 'vignette',
      overlayIntensity: 80,
      overlayTone: 'black',
      contentPosition: 'bottom',
      panelPadding: 28,
      panelBackgroundType: 'translucent',
      panelOpacity: 85,
      showDividerLine: true,
      dividerLineThickness: 3,
      textAlign: 'left',
    },
  },
];

// Every family here must be requested in the Google Fonts <link> of index.html, and `weights` must list exactly the
// upright weights that link loads for it and `italicWeights` exactly its italic weights (all checked by src/utils/fonts.test.ts).
// The ids are stored in saved customizations: never change an existing id string.
export const AVAILABLE_FONTS: FontOption[] = [
  { id: "'Montserrat', sans-serif", label: 'Montserrat (Moderna, Geométrica)', category: 'sans', weights: [400, 500, 600, 700, 800, 900], italicWeights: [400, 500, 600, 700, 800, 900] },
  { id: "'Inter', sans-serif", label: 'Inter (Neogrotesca, Neutra)', category: 'sans', weights: [300, 400, 500, 600, 700, 800, 900], italicWeights: [300, 400, 500, 600, 700, 800, 900] },
  { id: "'Poppins', sans-serif", label: 'Poppins (Amigable, Redondeada)', category: 'sans', weights: [300, 400, 500, 600, 700, 800, 900], italicWeights: [400] },
  { id: "'Merriweather', serif", label: 'Merriweather (Prensa Clásica, Serif)', category: 'serif', weights: [300, 400, 700, 900], italicWeights: [400] },
  { id: "'Playfair Display', serif", label: 'Playfair Display (Editorial Premium)', category: 'serif', weights: [400, 500, 600, 700, 800, 900], italicWeights: [400, 500, 600, 700, 800, 900] },
  { id: "'Roboto Slab', serif", label: 'Roboto Slab (Sólida, Periodística)', category: 'serif', weights: [400, 500, 600, 700, 800, 900] },
  { id: "'Archivo', sans-serif", label: 'Archivo (Grotesca, Compacta)', category: 'sans', weights: [400, 500, 600, 700, 800, 900], italicWeights: [400, 500, 600, 700, 800, 900] },
  { id: "'DM Sans', sans-serif", label: 'DM Sans (Limpia, Contemporánea)', category: 'sans', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000], italicWeights: [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000] },
  { id: "'Manrope', sans-serif", label: 'Manrope (Moderna, Técnica)', category: 'sans', weights: [300, 400, 500, 600, 700, 800] },
  { id: "'Instrument Sans', sans-serif", label: 'Instrument Sans (Precisa, Actual)', category: 'sans', weights: [400, 500, 600, 700], italicWeights: [400, 500, 600, 700] },
  { id: "'Lato', sans-serif", label: 'Lato (Cálida, Legible)', category: 'sans', weights: [300, 400, 700, 900], italicWeights: [400] },
  { id: "'Roboto', sans-serif", label: 'Roboto (Neutra, Versátil)', category: 'sans', weights: [300, 400, 500, 700, 900], italicWeights: [400] },
  { id: "'Raleway', sans-serif", label: 'Raleway (Elegante, Fina)', category: 'sans', weights: [400, 500, 600, 700, 800, 900] },
  { id: "'Lora', serif", label: 'Lora (Editorial, Cálida)', category: 'serif', weights: [400, 500, 600, 700] },
  { id: "'Libre Baskerville', serif", label: 'Libre Baskerville (Clásica, Libro)', category: 'serif', weights: [400, 700] },
  { id: "'Source Serif 4', serif", label: 'Source Serif 4 (Editorial, Sobria)', category: 'serif', weights: [400, 500, 600, 700, 800, 900] },
  { id: "'Anton', sans-serif", label: 'Anton (Impacto, Condensada)', category: 'display', weights: [400] },
  { id: "'Bebas Neue', sans-serif", label: 'Bebas Neue (Titular, Mayúsculas)', category: 'display', weights: [400] },
  { id: "'Oswald', sans-serif", label: 'Oswald (Condensada, Fuerte)', category: 'display', weights: [400, 500, 600, 700] },
];

export const FONT_WEIGHT_OPTIONS = [
  { id: 'normal', label: 'Regular (400)', cssWeight: '400' },
  { id: 'semibold', label: 'Semibold (600)', cssWeight: '600' },
  { id: 'bold', label: 'Bold (700)', cssWeight: '700' },
  { id: 'extrabold', label: 'Extrabold (800)', cssWeight: '800' },
  { id: 'black', label: 'Black (900)', cssWeight: '900' },
];

export const TITLE_SIZE_OPTIONS = [
  { id: 'small', label: 'Pequeño (19px)', fontSizePx: '19px' },
  { id: 'medium', label: 'Mediano (23px)', fontSizePx: '23px' },
  { id: 'large', label: 'Grande (28px)', fontSizePx: '28px' },
  { id: 'xlarge', label: 'Extra Grande (34px)', fontSizePx: '34px' },
];

export const SUBTITLE_SIZE_OPTIONS = [
  { id: 'small', label: 'Pequeña (12px)' },
  { id: 'medium', label: 'Mediana (14px)' },
  { id: 'large', label: 'Grande (16px)' },
];

export const CATEGORY_SIZE_OPTIONS = [
  { id: 'small', label: 'Pequeña (10px)' },
  { id: 'medium', label: 'Mediana (12px)' },
  { id: 'large', label: 'Grande (14px)' },
];

export const LOGO_POSITION_OPTIONS = [
  { id: 'top-left', label: 'Superior Izquierda' },
  { id: 'top-right', label: 'Superior Derecha' },
  { id: 'bottom-left', label: 'Inferior Izquierda' },
  { id: 'bottom-right', label: 'Inferior Derecha' },
  { id: 'stack', label: 'En el Panel / Stack' },
];

export const LOGO_SIZE_OPTIONS = [
  { id: 'small', label: 'Pequeño (42px)', heightPx: 42 },
  { id: 'medium', label: 'Mediano (60px)', heightPx: 60 },
  { id: 'large', label: 'Grande (82px)', heightPx: 82 },
  { id: 'xlarge', label: 'Extra Grande (110px)', heightPx: 110 },
];

export const OVERLAY_STYLE_OPTIONS = [
  { id: 'gradient-bottom', label: 'Degradado Inferior' },
  { id: 'gradient-dark', label: 'Degradado Oscuro Completo' },
  { id: 'soft', label: 'Sutil y Suave' },
  { id: 'vignette', label: 'Viñeta Enmarcada' },
  { id: 'solid-translucent', label: 'Sólido Translúcido' },
  { id: 'none', label: 'Sin Overlay (Directo)' },
];

export const SUBTITLE_STYLE_OPTIONS = [
  { id: 'classic', label: 'Clásico' },
  { id: 'italic', label: 'Cursiva Elegante' },
  { id: 'border-accent', label: 'Borde de Acento Lateral' },
  { id: 'highlight', label: 'Resaltado Suave' },
];

export const CATEGORY_STYLE_OPTIONS = [
  { id: 'badge', label: 'Etiqueta Rellena (Badge)' },
  { id: 'underline', label: 'Subrayado Destacado' },
  { id: 'simple', label: 'Texto Simple' },
  { id: 'upper-tag', label: 'Tag Superior' },
];

export const COMPOSITION_POSITION_OPTIONS = [
  { id: 'bottom', label: 'Abajo (Pie / Clásico)' },
  { id: 'center', label: 'Centrado Vertical' },
  { id: 'full', label: 'Expandido Completo' },
];
