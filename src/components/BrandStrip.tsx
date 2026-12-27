import React from 'react';
import { BrandStripView, StripDecor } from '../utils/brandStrip';

/** Side ornament, drawn for the left edge; the right one is the same turned around. */
const Ornament: React.FC<{ decor: StripDecor; color: string; side: 'left' | 'right' }> = ({ decor, color, side }) => (
  <svg
    viewBox="0 0 110 42"
    preserveAspectRatio="xMinYMid slice"
    className="absolute inset-y-0 h-full w-[26%]"
    style={{ [side]: 0, transform: side === 'right' ? 'rotate(180deg)' : undefined }}
    aria-hidden="true"
  >
    {Array.from({ length: decor === 'dots' ? 32 : 15 }, (_, i) => {
      const columns = decor === 'dots' ? 8 : 5;
      const fade = decor === 'dots' ? 1 - (i % columns) / columns : 0.7;
      return <circle key={i} cx={7 + (i % columns) * 7} cy={8 + Math.floor(i / columns) * 8.6} r={1.3} fill={color} opacity={fade} />;
    })}
    {decor === 'diagonals' && (
      <>
        <polygon points="46,42 78,10 98,30 86,42" fill={color} />
        <polygon points="34,42 62,14 67,19 44,42" fill={color} opacity={0.45} />
        <polygon points="84,8 92,0 108,0 92,16" fill={color} opacity={0.65} />
      </>
    )}
  </svg>
);

export const BrandStrip: React.FC<{ strip: BrandStripView; logoUrl?: string; mediaName: string }> = ({ strip, logoUrl, mediaName }) => (
  <div
    className="relative z-20 w-full shrink-0 overflow-hidden rounded-none"
    style={{ height: `${strip.height}px`, backgroundColor: strip.color }}
  >
    {strip.image ? (
      <img src={strip.image} alt={mediaName} draggable={false} className="block h-full w-full rounded-none object-cover" />
    ) : (
      <>
        {strip.decor === 'line' && <div className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: strip.decorColor }} />}
        {(strip.decor === 'diagonals' || strip.decor === 'dots') && (
          <>
            <Ornament decor={strip.decor} color={strip.decorColor} side="left" />
            <Ornament decor={strip.decor} color={strip.decorColor} side="right" />
          </>
        )}
        <div className="relative flex h-full items-center justify-center gap-2.5 px-3">
          {strip.showLogo && logoUrl && (
            <>
              <img
                src={logoUrl}
                alt={mediaName}
                crossOrigin="anonymous"
                className="shrink-0 object-contain"
                style={{ height: `${Math.round(strip.height * 0.62)}px`, width: 'auto', maxWidth: '92px' }}
              />
              {strip.text && <span className="h-[55%] w-px shrink-0" style={{ backgroundColor: strip.textColor, opacity: 0.5 }} />}
            </>
          )}
          {strip.text && (
            <span className="truncate text-[12px] font-bold" style={{ color: strip.textColor }}>
              {strip.text}
            </span>
          )}
        </div>
      </>
    )}
  </div>
);
