import React from 'react';
import { BrandStrip } from './BrandStrip';
import { stripReplacesFooter, type BrandStripView } from '../utils/brandStrip';
import {
  HermesTemplateCustomization,
  HermesCardFormat,
  HERMES_CARD_FORMATS,
  AVAILABLE_FONTS,
} from '../data/hermesOfficialTemplates';
import { effectiveFontWeight } from '../utils/fonts';
import { fetchImageViaProxy } from '../utils/imageExportHelper';
import { useFitScale } from '../hooks/useFitScale';
import { getLogoBox, getPanelBackground } from '../utils/cardStyle';
import { clampPan, computeImageFrame, panDeltaFromPixels } from '../utils/imageFraming';
import { websiteLinkStyle } from '../utils/websiteLinkStyle';
import {
  categoryTextStyle,
  subtitleTextStyle,
  textStyleKey,
  titleTextStyle,
  SUBTITLE_TEXT_CLASS,
  TITLE_TEXT_CLASS,
} from '../utils/textAdjustments';
import { highlightKey, highlightSpanStyle, needsHighlightRender, parseHighlights, stripHighlightMarkers } from '../utils/highlight';
import { accentBarProps, dividerLineProps, frameProps, graphicElementsKey, tagProps } from '../utils/graphicElements';
import { socialFooter, type SocialFooter, type SocialHandleSource } from '../utils/socialHandles';
import { SocialIcon } from './SocialIcons';

/** Social handles use the link's typography (font, size, weight, color) but never uppercase. */
const SOCIAL_TEXT_CLASS = 'font-mono text-[9.5px] tracking-wide';

export interface HermesCardCanvasProps {
  customization: HermesTemplateCustomization;
  headline: string;
  subtitle?: string;
  category?: string;
  imageUrl?: string;
  logoUrl?: string;
  mediaName?: string;
  websiteText?: string;
  /** The outlet's social accounts (identity); shown only when the customization turns them on. */
  socialSource?: SocialHandleSource;
  /** Brand strip of the outlet, already resolved; null or unset = the card shows none. */
  strip?: BrandStripView | null;
  /** Editorial call to action — always rendered as the last line of the footer. */
  imageZoom?: number; // 100 to 300
  /** Pan in -100..100 units of the available overflow (see utils/imageFraming). */
  imageOffsetX?: number;
  imageOffsetY?: number;
  /** When set, the photo can be dragged on the card to reframe it. */
  onChangeImageOffset?: (offsetX: number, offsetY: number) => void;
  containerRef?: React.RefObject<HTMLDivElement>;
  isExporting?: boolean;
  format?: HermesCardFormat;
}

export const HermesCardCanvas: React.FC<HermesCardCanvasProps> = ({
  customization,
  headline,
  subtitle,
  category,
  imageUrl,
  logoUrl,
  mediaName = 'TITULAR',
  websiteText,
  socialSource,
  strip = null,
  imageZoom = 100,
  imageOffsetX = 0,
  imageOffsetY = 0,
  onChangeImageOffset,
  containerRef,
  isExporting = false,
  format = 'instagram-feed',
}) => {
  const isStory = format === 'instagram-story';
  const isSquare = format === 'square-post';
  const aspectClass = isStory ? 'aspect-[9/16]' : isSquare ? 'aspect-square' : 'aspect-[4/5]';

  // Long headlines and subtitles shrink to fit their line limit instead of being cut with an ellipsis.
  const headlineRef = React.useRef<HTMLHeadingElement>(null);
  const subtitleRef = React.useRef<HTMLParagraphElement>(null);
  // Optional line height / letter spacing / uppercase / italic: inline overrides only for set fields
  // (none set = no inline style, today's classes). The fit measures the rendered element, so these
  // styles are part of the measurement; their key re-runs the fit when they change.
  const titleStyle = titleTextStyle(customization);
  const subtitleStyle = subtitleTextStyle(customization);
  // Highlighted words ([[...]] in the text) render as inline spans; the marker/padding changes the width,
  // so the highlight look is part of the fit key.
  // The frame insets the card content (narrower text) and the tag/line position move the text block,
  // so the graphic elements are part of the fit key too.
  const fitDeps = [
    format,
    customization.fontFamily,
    customization.secondaryFontFamily,
    customization.subtitleStyle,
    highlightKey(customization),
    graphicElementsKey(customization),
  ];
  const headlineScale = useFitScale(
    headlineRef,
    [headline, customization.titleSize, customization.titleWeight, textStyleKey(titleStyle), ...fitDeps],
    { min: 0.6 }
  );
  const subtitleScale = useFitScale(
    subtitleRef,
    [
      subtitle,
      customization.showSubtitle,
      customization.subtitleSize,
      customization.subtitleWeight,
      textStyleKey(subtitleStyle),
      ...fitDeps,
    ],
    { min: 0.8 }
  );
  // Text without markers renders exactly as before (the raw string, no spans).
  const highlightStyle = highlightSpanStyle(customization);
  const renderHighlighted = (text: string) =>
    needsHighlightRender(text)
      ? parseHighlights(text).map((segment, index) =>
          segment.highlighted ? (
            <span key={index} style={highlightStyle}>
              {segment.text}
            </span>
          ) : (
            <React.Fragment key={index}>{segment.text}</React.Fragment>
          )
        )
      : text;

  // Helper for font size mapping
  const getTitleFontSize = () => {
    switch (customization.titleSize) {
      case 'small':
        return 'clamp(18px, 3.8cqi, 22px)';
      case 'medium':
        return 'clamp(21px, 4.5cqi, 26px)';
      case 'large':
        return 'clamp(24px, 5.2cqi, 31px)';
      case 'xlarge':
        return 'clamp(28px, 6.0cqi, 36px)';
      default:
        return 'clamp(24px, 5.2cqi, 31px)';
    }
  };

  // Weights the font has no face for would be faux bold in the preview but not in the PNG export.
  const renderWeight = (fontFamily: string | undefined, weight: string) =>
    String(effectiveFontWeight(AVAILABLE_FONTS, fontFamily, Number(weight)));

  const getTitleFontWeight = () => renderWeight(customization.fontFamily, getRequestedTitleFontWeight());

  const getRequestedTitleFontWeight = () => {
    switch (customization.titleWeight) {
      case 'normal':
        return '400';
      case 'semibold':
        return '600';
      case 'bold':
        return '700';
      case 'extrabold':
        return '800';
      case 'black':
        return '900';
      default:
        return '800';
    }
  };

  const getSubtitleFontSize = () => {
    switch (customization.subtitleSize) {
      case 'small':
        return 'clamp(11px, 2.2cqi, 13px)';
      case 'large':
        return 'clamp(14px, 2.8cqi, 16px)';
      case 'medium':
      default:
        return 'clamp(12px, 2.5cqi, 14px)';
    }
  };

  const getSubtitleFontWeight = () =>
    renderWeight(customization.secondaryFontFamily || customization.fontFamily, getRequestedSubtitleFontWeight());

  const getRequestedSubtitleFontWeight = () => {
    switch (customization.subtitleWeight) {
      case 'bold':
        return '700';
      case 'semibold':
        return '600';
      case 'normal':
      default:
        return '400';
    }
  };

  const getCategoryFontSize = () => {
    switch (customization.categorySize) {
      case 'small':
        return 'clamp(9px, 1.8cqi, 11px)';
      case 'large':
        return 'clamp(12px, 2.4cqi, 14px)';
      case 'medium':
      default:
        return 'clamp(10px, 2.0cqi, 12px)';
    }
  };

  // Optional own category font (unset = today's: the headline font for the badge, monospace otherwise);
  // the weight is resolved against the font that renders it, never a faux bold.
  const categoryFont = categoryTextStyle(customization);
  const getCategoryFontWeight = () => String(categoryFont.fontWeight);

  const logoBox = getLogoBox(customization.logoSize);
  const footerLogoBox = getLogoBox(customization.logoSize, 0.6);
  // No link field set = no inline override: the link keeps today's classes exactly.
  const websiteLink = websiteLinkStyle(customization);
  // Optional social handles (utils/socialHandles): null = no element at all, the footer is today's.
  // They live in the footer, below the text block, so they never change the headline/subtitle width:
  // no fit re-measure is needed for them. Items wrap instead of overflowing the card.
  const social = socialFooter(socialSource, customization);
  const socialTextStyle: React.CSSProperties = { ...websiteLink.style, textTransform: 'none' };
  const renderSocialItems = (footer: SocialFooter) =>
    footer.items.map((item) => (
      <span
        key={item.network}
        className={`inline-flex items-center gap-1 whitespace-nowrap max-w-full rounded-none ${SOCIAL_TEXT_CLASS}`}
        style={socialTextStyle}
      >
        <SocialIcon network={item.network} />
        {footer.style === 'icon-handle' && <span className="min-w-0 truncate">{item.label}</span>}
      </span>
    ));
  // 'footer' placement: the footer keeps its top rule and gets the handles as a second row below the
  // link and footer logos. Without socials (or beside the link) the footer row is exactly today's.
  const wrapFooter = (row: React.ReactNode) =>
    social?.placement === 'footer' ? (
      <div className="pt-2 border-t border-white/20 flex flex-col gap-1.5 text-[10px] rounded-none">
        {row}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0 text-white/90 font-medium rounded-none">
          {renderSocialItems(social)}
        </div>
      </div>
    ) : (
      row
    );

  // Overlay background CSS generator
  const getOverlayBackground = () => {
    const alpha = Math.min(1, Math.max(0, (customization.overlayIntensity ?? 80) / 100));
    const tone = customization.overlayTone || 'black';
    let baseRgb = '0, 0, 0';
    if (tone === 'blue') baseRgb = '15, 23, 42';
    if (tone === 'red') baseRgb = '45, 10, 10';
    if (tone === 'custom' && customization.customOverlayColor) {
      // Return solid translucent with custom color
      return customization.customOverlayColor;
    }

    switch (customization.overlayStyle) {
      case 'gradient-dark':
        return `linear-gradient(to top, rgba(${baseRgb}, ${alpha}) 0%, rgba(${baseRgb}, ${alpha * 0.8}) 45%, rgba(${baseRgb}, ${alpha * 0.4}) 100%)`;
      case 'soft':
        return `linear-gradient(to top, rgba(${baseRgb}, ${alpha * 0.9}) 0%, rgba(${baseRgb}, ${alpha * 0.5}) 50%, rgba(${baseRgb}, 0.1) 100%)`;
      case 'vignette':
        return `radial-gradient(circle at center, rgba(${baseRgb}, ${alpha * 0.3}) 0%, rgba(${baseRgb}, ${alpha * 0.95}) 100%)`;
      case 'solid-translucent':
        return `rgba(${baseRgb}, ${alpha * 0.85})`;
      case 'none':
        return 'transparent';
      case 'gradient-bottom':
      default:
        return `linear-gradient(to top, rgba(${baseRgb}, ${alpha}) 0%, rgba(${baseRgb}, ${alpha * 0.85}) 35%, rgba(${baseRgb}, ${alpha * 0.3}) 65%, transparent 100%)`;
    }
  };

  // Effective title and subtitle colors
  const effectiveTitleColor = customization.titleColor || '#ffffff';
  const effectiveSubtitleColor = customization.subtitleColor || '#e2e8f0';
  const effectiveCategoryColor = customization.categoryColor || '#ffffff';

  // Title, Subtitle, Category alignments
  const titleAlign = customization.titleAlign || customization.textAlign || 'left';
  const subtitleAlign = customization.subtitleAlign || customization.textAlign || 'left';
  const categoryAlign = customization.categoryAlign || customization.textAlign || 'left';

  // Optional graphic elements (utils/graphicElements): unset = today's divider and no bar, frame or tag.
  const panelPadding = isStory
    ? customization.panelPadding
      ? Math.round(customization.panelPadding * 1.15)
      : 28
    : customization.panelPadding ?? 24;
  const dividerLine = dividerLineProps(customization, titleAlign);
  const accentBar = accentBarProps(customization, titleAlign, panelPadding);
  const frame = frameProps(customization);
  // A strip that carries the link replaces the plain footer, unless that one also shows social accounts or a logo.
  const hasFooterLogo = customization.showLogo !== false && ['bottom-left', 'bottom-right'].includes(customization.logoPosition ?? '');
  const hidesFooter = stripReplacesFooter(strip) && !social && !hasFooterLogo;
  const brandStrip = strip && (
    <BrandStrip
      strip={strip}
      logoUrl={logoUrl}
      mediaName={mediaName}
      weightFor={(weight) => renderWeight(customization.fontFamily, weight)}
    />
  );
  // The capsule floats: it goes inside the panel, which is its background. The others are the foot of the card.
  const isCapsule = strip?.style === 'capsule' && !strip.image;
  const tag = tagProps(customization);
  const renderDividerLine = (position: string) =>
    dividerLine && dividerLine.position === position ? (
      <div className={dividerLine.className} style={dividerLine.style} />
    ) : null;
  // With the accent bar on, the text block (tag, category, headline, subtitle) is grouped so the bar can
  // span it from the panel's side padding; the group keeps the panel's spacing and full width.
  const wrapTextBlock = (children: React.ReactNode) =>
    accentBar ? (
      <div className="relative w-full flex flex-col space-y-2.5 card-wide:space-y-3 rounded-none">
        <div className="pointer-events-none rounded-none" style={accentBar.style} />
        {children}
      </div>
    ) : (
      children
    );

  // Fallback image if none provided
  const effectiveImage = imageUrl || 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=1200&q=80';

  // Image framing (Zoom + Pan). The photo is sized like object-fit: cover times the zoom and
  // moved only within its overflow, so it always covers the whole card (no empty gaps).
  const imageLayerRef = React.useRef<HTMLDivElement>(null);
  const [layerSize, setLayerSize] = React.useState<{ width: number; height: number } | null>(null);
  // Natural size of the photo, tagged with the image it was measured for, so a new photo is
  // never framed with the previous one's proportions.
  const [measuredImage, setMeasuredImage] = React.useState<{ src: string; width: number; height: number } | null>(
    null
  );
  const naturalSize = measuredImage?.src === effectiveImage ? measuredImage : null;

  React.useEffect(() => {
    const layer = imageLayerRef.current;
    if (!layer) return;
    const measure = () => {
      const { clientWidth, clientHeight } = layer;
      if (clientWidth > 0 && clientHeight > 0) {
        setLayerSize((prev) =>
          prev && prev.width === clientWidth && prev.height === clientHeight
            ? prev
            : { width: clientWidth, height: clientHeight }
        );
      }
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(layer);
    return () => observer.disconnect();
  }, []);

  const imageFrame =
    layerSize && naturalSize
      ? computeImageFrame({
          containerWidth: layerSize.width,
          containerHeight: layerSize.height,
          naturalWidth: naturalSize.width,
          naturalHeight: naturalSize.height,
          zoom: imageZoom,
          panX: imageOffsetX,
          panY: imageOffsetY,
        })
      : null;

  // Until both sizes are known, fall back to a centered cover image (never a gap).
  const imageStyle: React.CSSProperties = imageFrame
    ? {
        position: 'absolute',
        width: `${imageFrame.width}px`,
        height: `${imageFrame.height}px`,
        left: `${imageFrame.left}px`,
        top: `${imageFrame.top}px`,
        maxWidth: 'none',
        maxHeight: 'none',
      }
    : {};

  // Drag to reframe: pointer movement is converted into pan units of the current overflow.
  const dragRef = React.useRef<{ pointerId: number; x: number; y: number; panX: number; panY: number; scale: number } | null>(null);
  const canDrag = Boolean(onChangeImageOffset) && !isExporting;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canDrag || e.button !== 0) return;
    // The card may be shown scaled down (phones): pointer pixels are converted to the card's own pixels.
    const scale = e.currentTarget.getBoundingClientRect().width / e.currentTarget.offsetWidth || 1;
    dragRef.current = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, panX: imageOffsetX, panY: imageOffsetY, scale };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId || !imageFrame || !layerSize || !onChangeImageOffset) return;
    const overflowX = imageFrame.width - layerSize.width;
    const overflowY = imageFrame.height - layerSize.height;
    onChangeImageOffset(
      Math.round(clampPan(drag.panX + panDeltaFromPixels((e.clientX - drag.x) / drag.scale, overflowX))),
      Math.round(clampPan(drag.panY + panDeltaFromPixels((e.clientY - drag.y) / drag.scale, overflowY)))
    );
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId !== e.pointerId) return;
    dragRef.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  // Content alignment class (bottom, center, full). The wrapper gets flex-1 so these
  // justify-* values have free vertical space to act on; 'full' stretches the panel itself.
  const contentPlacementClass =
    customization.contentPosition === 'center'
      ? 'justify-center'
      : customization.contentPosition === 'full'
      ? 'justify-start'
      : 'justify-end';
  const isFullExpansion = customization.contentPosition === 'full';

  return (
    <div
      ref={containerRef}
      id="hermes-card-canvas"
      className={`relative w-full ${aspectClass} overflow-hidden bg-[#090d16] flex flex-col justify-between select-none rounded-none shadow-none transition-all duration-300 ${
        canDrag ? 'cursor-grab active:cursor-grabbing' : ''
      }`}
      style={{
        fontFamily: customization.fontFamily,
        boxShadow: 'none',
        borderRadius: 0,
        touchAction: canDrag ? 'none' : undefined,
        ...frame?.rootStyle,
      }}
      onPointerDown={canDrag ? handlePointerDown : undefined}
      onPointerMove={canDrag ? handlePointerMove : undefined}
      onPointerUp={canDrag ? handlePointerEnd : undefined}
      onPointerCancel={canDrag ? handlePointerEnd : undefined}
    >
      {/* 1. LAYER: BACKGROUND IMAGE (Always 100% cover, no black bars) */}
      <div
        ref={imageLayerRef}
        className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none rounded-none"
      >
        <img
          src={effectiveImage}
          data-card-photo
          alt={stripHighlightMarkers(headline)}
          crossOrigin="anonymous"
          draggable={false}
          className={imageFrame ? 'rounded-none' : 'w-full h-full object-cover rounded-none'}
          style={imageStyle}
          onLoad={(e) => {
            const { naturalWidth, naturalHeight } = e.currentTarget;
            if (naturalWidth > 0 && naturalHeight > 0) {
              setMeasuredImage((prev) =>
                prev && prev.src === effectiveImage && prev.width === naturalWidth && prev.height === naturalHeight
                  ? prev
                  : { src: effectiveImage, width: naturalWidth, height: naturalHeight }
              );
            }
          }}
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            const fallbackSrc =
              'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=1200&q=80';
            if (
              !target.dataset.triedProxy &&
              effectiveImage &&
              !effectiveImage.startsWith('data:') &&
              !effectiveImage.startsWith('blob:')
            ) {
              target.dataset.triedProxy = 'true';
              const failedSrc = target.src;
              void fetchImageViaProxy(effectiveImage).then((dataUrl) => {
                // Skip when the card already moved on to another image.
                if (target.src === failedSrc) target.src = dataUrl || fallbackSrc;
              });
            } else {
              target.src = fallbackSrc;
            }
          }}
        />
      </div>

      {/* 2. LAYER: DYNAMIC OVERLAY (Gradient/Solid/Vignette) */}
      <div
        className="absolute inset-0 w-full h-full pointer-events-none rounded-none transition-all duration-200"
        style={{
          background: getOverlayBackground(),
          boxShadow: 'none',
        }}
      />

      {/* 3. LAYER: TOP BAR (Logo Top-Left, Logo Top-Right, Category Top) */}
      <div className={`relative z-20 w-full ${isStory ? 'p-5 card-wide:p-6 pt-7 card-wide:pt-9' : 'p-4 card-wide:p-5'} flex items-start justify-between`}>
        {/* LOGO TOP LEFT */}
        {customization.showLogo !== false && customization.logoPosition === 'top-left' && (
          <div
            className="flex items-center"
            style={{ opacity: (customization.logoOpacity ?? 100) / 100 }}
          >
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={mediaName}
                crossOrigin="anonymous"
                className="shrink-0 object-contain rounded-none"
                style={{ height: `${logoBox.height}px`, width: 'auto', maxWidth: `${logoBox.maxWidth}px` }}
              />
            ) : (
              <div className="px-2.5 py-1 bg-black/90 border border-white/20 text-white font-mono font-bold text-[11px] rounded-none">
                {mediaName}
              </div>
            )}
          </div>
        )}

        {/* TOP CATEGORY BADGE (If upper-tag or standard top category) */}
        {customization.showCategory && customization.categoryStyle === 'upper-tag' && (
          <div
            className={`flex ${
              categoryAlign === 'center'
                ? 'mx-auto'
                : categoryAlign === 'right'
                ? 'ml-auto'
                : ''
            }`}
          >
            <span
              className="px-3 py-1 text-white uppercase tracking-wider font-mono rounded-none"
              style={{
                backgroundColor: customization.primaryColor,
                fontFamily: categoryFont.fontFamily,
                fontSize: getCategoryFontSize(),
                fontWeight: getCategoryFontWeight(),
              }}
            >
              {category || 'NOTICIA'}
            </span>
          </div>
        )}

        {/* LOGO TOP RIGHT */}
        {customization.showLogo !== false && customization.logoPosition === 'top-right' && (
          <div
            className="flex items-center ml-auto"
            style={{ opacity: (customization.logoOpacity ?? 100) / 100 }}
          >
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={mediaName}
                crossOrigin="anonymous"
                className="shrink-0 object-contain rounded-none"
                style={{ height: `${logoBox.height}px`, width: 'auto', maxWidth: `${logoBox.maxWidth}px` }}
              />
            ) : (
              <div className="px-2.5 py-1 bg-black/90 border border-white/20 text-white font-mono font-bold text-[11px] rounded-none">
                {mediaName}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. LAYER: EDITORIAL CONTENT PANEL */}
      <div className={`relative z-20 w-full flex flex-col flex-1 ${contentPlacementClass}`}>
        <div
          className={`w-full flex flex-col space-y-2.5 card-wide:space-y-3 transition-all rounded-none ${
            isFullExpansion ? 'flex-1 justify-between' : ''
          }`}
          style={{
            padding: `${panelPadding}px`,
            background: getPanelBackground(customization.panelBackgroundType, customization.secondaryColor, customization.panelOpacity),
            borderRadius: 0,
            boxShadow: 'none',
          }}
        >
          {/* LOGO IN STACK IF SELECTED */}
          {customization.showLogo !== false && customization.logoPosition === 'stack' && (
            <div
              className={`flex items-center mb-1 ${
                titleAlign === 'center' ? 'justify-center' : titleAlign === 'right' ? 'justify-end' : 'justify-start'
              }`}
              style={{ opacity: (customization.logoOpacity ?? 100) / 100 }}
            >
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={mediaName}
                  crossOrigin="anonymous"
                  className="shrink-0 object-contain rounded-none"
                  style={{ height: `${logoBox.height}px`, width: 'auto', maxWidth: `${logoBox.maxWidth}px` }}
                />
              ) : (
                <span className="text-[11px] font-mono font-bold text-white/90 uppercase tracking-wider">
                  {mediaName}
                </span>
              )}
            </div>
          )}

          {wrapTextBlock(
            <>
              {/* OPTIONAL HIGHLIGHTED TAG (BADGE) */}
              {tag && (
                <div
                  className={`flex items-center ${
                    titleAlign === 'center' ? 'justify-center' : titleAlign === 'right' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <span
                    className="px-2.5 py-1 uppercase tracking-wider rounded-none"
                    style={{
                      ...tag.style,
                      fontFamily: customization.fontFamily,
                      fontSize: 'clamp(10px, 2.0cqi, 12px)',
                      fontWeight: renderWeight(customization.fontFamily, '800'),
                      lineHeight: 1.3,
                    }}
                  >
                    {tag.text}
                  </span>
                </div>
              )}

              {/* CATEGORY (BADGE, UNDERLINE, SIMPLE) */}
              {customization.showCategory && customization.categoryStyle !== 'upper-tag' && (
                <div
                  className={`flex items-center ${
                    categoryAlign === 'center'
                      ? 'justify-center'
                      : categoryAlign === 'right'
                      ? 'justify-end'
                      : 'justify-start'
                  }`}
                >
                  {customization.categoryStyle === 'badge' && (
                    <span
                      className="px-3 py-1 text-white uppercase tracking-wider rounded-none"
                      style={{
                        backgroundColor: customization.primaryColor,
                        fontFamily: categoryFont.fontFamily,
                        fontSize: getCategoryFontSize(),
                        fontWeight: getCategoryFontWeight(),
                      }}
                    >
                      {category || 'ACTUALIDAD'}
                    </span>
                  )}

                  {customization.categoryStyle === 'underline' && (
                    <span
                      className="uppercase tracking-wider pb-1 border-b-2 font-mono"
                      style={{
                        color: effectiveCategoryColor,
                        borderColor: customization.primaryColor,
                        fontFamily: categoryFont.fontFamily,
                        fontSize: getCategoryFontSize(),
                        fontWeight: getCategoryFontWeight(),
                      }}
                    >
                      {category || 'ACTUALIDAD'}
                    </span>
                  )}

                  {customization.categoryStyle === 'simple' && (
                    <span
                      className="uppercase tracking-wider font-mono"
                      style={{
                        color: effectiveCategoryColor,
                        fontFamily: categoryFont.fontFamily,
                        fontSize: getCategoryFontSize(),
                        fontWeight: getCategoryFontWeight(),
                      }}
                    >
                      {category || 'ACTUALIDAD'}
                    </span>
                  )}
                </div>
              )}

              {/* DECORATIVE DIVIDER LINE (default position: above the headline) */}
              {renderDividerLine('above-title')}

              {/* HEADLINE / TITULAR */}
              <h2
                ref={headlineRef}
                className={`${TITLE_TEXT_CLASS} rounded-none ${isStory ? 'line-clamp-4' : 'line-clamp-3'}`}
                style={{
                  ...titleStyle,
                  ['--fit-scale' as string]: headlineScale,
                  fontFamily: customization.fontFamily,
                  fontWeight: getTitleFontWeight(),
                  fontSize: `calc(${getTitleFontSize()} * var(--fit-scale, 1))`,
                  color: effectiveTitleColor,
                  textAlign: titleAlign,
                  textShadow: 'none',
                }}
              >
                {renderHighlighted(headline)}
              </h2>

              {renderDividerLine('below-title')}

              {/* SUBTITLE / BAJADA */}
              {customization.showSubtitle && subtitle && (
                <p
                  ref={subtitleRef}
                  className={`${SUBTITLE_TEXT_CLASS} rounded-none ${isStory ? 'line-clamp-3' : 'line-clamp-2'} ${
                    customization.subtitleStyle === 'italic'
                      ? 'italic'
                      : customization.subtitleStyle === 'highlight'
                      ? 'bg-black/70 px-2.5 py-1 border-l-2'
                      : customization.subtitleStyle === 'border-accent'
                      ? 'pl-2.5 border-l-2'
                      : 'font-normal opacity-95'
                  }`}
                  style={{
                    ...subtitleStyle,
                    ['--fit-scale' as string]: subtitleScale,
                    fontFamily: customization.secondaryFontFamily || customization.fontFamily,
                    fontWeight: getSubtitleFontWeight(),
                    fontSize: `calc(${getSubtitleFontSize()} * var(--fit-scale, 1))`,
                    color: effectiveSubtitleColor,
                    borderColor: customization.primaryColor,
                    textAlign: subtitleAlign,
                    textShadow: 'none',
                  }}
                >
                  {renderHighlighted(subtitle)}
                </p>
              )}
            </>
          )}

          {renderDividerLine('above-footer')}

          {/* FOOTER BAR: WEBSITE DOMAIN & BOTTOM LOGOS (+ optional social handles row) */}
          {!hidesFooter && wrapFooter(
            <div
              className={
                social?.placement === 'footer'
                  ? 'flex items-center justify-between rounded-none'
                  : 'pt-2 border-t border-white/20 flex items-center justify-between text-[10px] rounded-none'
              }
            >
              {/* LOGO BOTTOM LEFT */}
              {customization.showLogo !== false && customization.logoPosition === 'bottom-left' && (
                <div
                  className="flex items-center mr-2"
                  style={{ opacity: (customization.logoOpacity ?? 100) / 100 }}
                >
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt={mediaName}
                      crossOrigin="anonymous"
                      className="shrink-0 object-contain rounded-none"
                      style={{ height: `${footerLogoBox.height}px`, width: 'auto', maxWidth: `${footerLogoBox.maxWidth}px` }}
                    />
                  ) : (
                    <span className="font-mono text-[10px] font-bold text-white/90 uppercase">{mediaName}</span>
                  )}
                </div>
              )}

              {/* DOMAIN / BRANDING (+ social handles beside the link, wrapping when they do not fit) */}
              <div
                className={
                  social?.placement === 'beside-link'
                    ? 'flex flex-wrap items-center gap-x-1.5 gap-y-1 min-w-0 text-white/90 font-medium'
                    : 'flex items-center gap-1.5 text-white/90 font-medium'
                }
              >
                <span
                  className="h-1.5 w-1.5 rounded-none shrink-0"
                  style={{ backgroundColor: customization.primaryColor }}
                />
                <span className={websiteLink.className} style={websiteLink.style}>
                  {websiteText || 'TUMEDIO.COM'}
                </span>
                {social?.placement === 'beside-link' && (
                  <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0 ml-1.5 rounded-none">
                    {renderSocialItems(social)}
                  </span>
                )}
              </div>

              {/* LOGO BOTTOM RIGHT */}
              {customization.showLogo !== false && customization.logoPosition === 'bottom-right' && (
                <div
                  className="flex items-center ml-auto"
                  style={{ opacity: (customization.logoOpacity ?? 100) / 100 }}
                >
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt={mediaName}
                      crossOrigin="anonymous"
                      className="shrink-0 object-contain rounded-none"
                      style={{ height: `${footerLogoBox.height}px`, width: 'auto', maxWidth: `${footerLogoBox.maxWidth}px` }}
                    />
                  ) : (
                    <span className="font-mono text-[10px] font-bold text-white/90 uppercase">{mediaName}</span>
                  )}
                </div>
              )}
            </div>
          )}

          {isCapsule && <div className="pt-1.5 rounded-none">{brandStrip}</div>}
        </div>
      </div>

      {!isCapsule && brandStrip}

      {/* OPTIONAL FRAME: drawn on top, inside the card bounds (the content is inset by its width) */}
      {frame && <div className="absolute inset-0 z-30 pointer-events-none rounded-none" style={frame.overlayStyle} />}
    </div>
  );
};
