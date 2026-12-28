import React from 'react';
import { BrandStripView, CARD_WIDTH, stripTextSizes } from '../utils/brandStrip';

const JUSTIFY = { left: 'justify-start', center: 'justify-center', spread: 'justify-between' };
/** How much the wave rises over the panel; less than the smallest panel padding (12px). */
const WAVE_OVERLAP = 10;

interface BrandStripProps {
  strip: BrandStripView;
  logoUrl?: string;
  mediaName: string;
  /** Weight the card font really has: a synthetic bold would not be exported. */
  weightFor?: (weight: string) => string;
}

/**
 * The export draws every `<img>` over the rest of the card (see utils/imageExportHelper), so nothing here goes on top
 * of the logo or of the own image, and neither has rounded corners.
 */
export const BrandStrip: React.FC<BrandStripProps> = ({ strip, logoUrl, mediaName, weightFor = (weight) => weight }) => {
  const { style, height } = strip;

  if (strip.image) {
    return (
      <div className="relative z-20 w-full shrink-0 overflow-hidden rounded-none" style={{ height, backgroundColor: strip.background }}>
        <img src={strip.image} alt={mediaName} draggable={false} className="block h-full w-full rounded-none object-cover" />
      </div>
    );
  }

  const hasLogo = strip.showLogo && Boolean(logoUrl);
  const isSplit = style === 'split' || style === 'cut';
  const sizes = stripTextSizes(strip, hasLogo);
  const lineHeight = Math.max(4, Math.round(height * 0.12));
  const paddingTop = style === 'minimal' ? lineHeight : style === 'wave' ? 12 : 0;
  const logoHeight = Math.round((height - paddingTop) * (strip.logoTile ? 0.58 : 0.66));
  const textTransform = strip.uppercase ? 'uppercase' : 'none';

  const logo = hasLogo && (
    <span
      className="flex shrink-0 items-center"
      style={strip.logoTile ? { backgroundColor: '#ffffff', padding: '3px 6px', borderRadius: 4 } : undefined}
    >
      <img
        src={logoUrl}
        alt={mediaName}
        crossOrigin="anonymous"
        draggable={false}
        className="shrink-0 rounded-none object-contain"
        style={{ height: logoHeight, width: 'auto', maxWidth: 92 }}
      />
    </span>
  );
  const name = (color: string) =>
    strip.name && (
      <span className="min-w-0 truncate" style={{ color, fontSize: sizes.name, fontWeight: weightFor('800'), lineHeight: 1.25, textTransform }}>
        {strip.name}
      </span>
    );
  const link = strip.link && (
    <span className="min-w-0 truncate" style={{ color: strip.textColor, fontSize: sizes.link, fontWeight: weightFor('600'), lineHeight: 1.25, textTransform }}>
      {strip.link}
    </span>
  );

  // Without a logo, the accent block carries the name instead.
  const nameInBlock = isSplit && !hasLogo && Boolean(strip.name);
  const inlineLogo = isSplit ? null : logo;
  const inlineName = nameInBlock ? null : name(strip.textColor);
  const hasLead = Boolean(inlineLogo || inlineName);
  const content = (
    <div className={`relative flex h-full min-w-0 flex-1 items-center gap-2.5 ${JUSTIFY[strip.align]}`} style={{ padding: `${paddingTop}px 16px 0` }}>
      {hasLead && (
        <div className="flex min-w-0 items-center gap-2.5">
          {inlineLogo}
          {inlineName}
        </div>
      )}
      {hasLead && link && strip.align !== 'spread' && (
        <span className="shrink-0" style={{ width: 2, height: sizes.name, backgroundColor: isSplit || style === 'wave' ? strip.textColor : strip.accent }} />
      )}
      {link}
    </div>
  );

  if (style === 'capsule') {
    return (
      <div
        className={`relative z-20 flex w-full shrink-0 rounded-none ${JUSTIFY[strip.align]}`}
        style={{ height }}
      >
        <div
          className="flex min-w-0 max-w-full overflow-hidden"
          style={{ flex: strip.align === 'spread' ? '1 1 auto' : '0 1 auto', borderRadius: 999, backgroundColor: strip.background }}
        >
          {content}
        </div>
      </div>
    );
  }

  if (style === 'wave') {
    return (
      <div className="relative z-20 flex w-full shrink-0 rounded-none" style={{ height, marginTop: -WAVE_OVERLAP }}>
        <svg viewBox={`0 0 ${CARD_WIDTH} ${height}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <path d={`M0,4 C140,14 260,-3 ${CARD_WIDTH},2 V${height} H0 Z`} fill={strip.accent} />
          <path d={`M0,14 C140,2 270,20 ${CARD_WIDTH},8 V${height} H0 Z`} fill={strip.background} />
        </svg>
        {content}
      </div>
    );
  }

  const echoSize = Math.round(height * 1.15);
  return (
    <div className="relative z-20 flex w-full shrink-0 overflow-hidden rounded-none" style={{ height, backgroundColor: strip.background }}>
      {style === 'minimal' && <div className="absolute inset-x-0 top-0" style={{ height: lineHeight, backgroundColor: strip.accent }} />}
      {style === 'echo' && strip.echoName && (
        <div
          className="absolute left-0 top-0 whitespace-nowrap"
          style={{ color: strip.textColor, opacity: 0.14, fontSize: echoSize, fontWeight: weightFor('800'), lineHeight: `${height}px`, letterSpacing: '-0.03em', textTransform }}
          aria-hidden="true"
        >
          {/* Enough copies to cross the card, counting 0.4em per letter. */}
          {Array(Math.ceil(CARD_WIDTH / (strip.echoName.length * echoSize * 0.4)) + 1).fill(strip.echoName).join(' · ')}
        </div>
      )}
      {isSplit && (
        <div className="relative flex shrink-0 items-center" style={{ backgroundColor: strip.accent, padding: '0 14px', maxWidth: '60%' }}>
          {logo}
          {nameInBlock && name(strip.accentTextColor)}
          {style === 'cut' && (
            <svg viewBox="0 0 20 100" preserveAspectRatio="none" className="absolute top-0 h-full" style={{ left: 'calc(100% - 1px)', width: 20 }} aria-hidden="true">
              <polygon points="0,0 20,0 0,100" fill={strip.accent} />
            </svg>
          )}
        </div>
      )}
      {style === 'cut' && <div className="shrink-0" style={{ width: 12 }} />}
      {content}
    </div>
  );
};
