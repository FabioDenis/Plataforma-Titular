import React from 'react';
import { Facebook, Instagram, Youtube } from 'lucide-react';
import type { SocialNetwork } from '../utils/socialHandles';

/**
 * Social network icons as inline <svg> elements in the card DOM (never <img src=svg> or CSS backgrounds),
 * so the PNG export, which clones the DOM, draws them like the preview. They are stroked with currentColor
 * (they follow the footer text color) and sized in em (they follow the footer text size).
 * Instagram, Facebook and YouTube come from lucide; X, TikTok and WhatsApp are simple own outlines in the
 * same 24px, 2px-stroke style.
 */

const ICON_STYLE: React.CSSProperties = { width: '1.25em', height: '1.25em', flexShrink: 0, display: 'block' };

const OutlineSvg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    style={ICON_STYLE}
  >
    {children}
  </svg>
);

const XIcon = () => (
  <OutlineSvg>
    <path d="M4 4l11.733 16h4.267l-11.733 -16z" />
    <path d="M4 20l6.768 -6.768" />
    <path d="M13.228 10.772l6.772 -6.772" />
  </OutlineSvg>
);

const TikTokIcon = () => (
  <OutlineSvg>
    <path d="M21 7.917v4.034a9.948 9.948 0 0 1 -5 -1.951v4.5a6.5 6.5 0 1 1 -8 -6.326v4.326a2.5 2.5 0 1 0 4 2v-11.5h4.083a6.005 6.005 0 0 0 4.917 4.917z" />
  </OutlineSvg>
);

const WhatsAppIcon = () => (
  <OutlineSvg>
    <path d="M3 21l1.65 -3.8a9 9 0 1 1 3.4 2.9l-5.05 .9" />
    <path d="M9 10a.5 .5 0 0 0 1 0v-1a.5 .5 0 0 0 -1 0v1a5 5 0 0 0 5 5h1a.5 .5 0 0 0 0 -1h-1a.5 .5 0 0 0 0 1" />
  </OutlineSvg>
);

export const SocialIcon: React.FC<{ network: SocialNetwork }> = ({ network }) => {
  switch (network) {
    case 'instagram':
      return <Instagram aria-hidden="true" style={ICON_STYLE} />;
    case 'facebook':
      return <Facebook aria-hidden="true" style={ICON_STYLE} />;
    case 'youtube':
      return <Youtube aria-hidden="true" style={ICON_STYLE} />;
    case 'x':
      return <XIcon />;
    case 'tiktok':
      return <TikTokIcon />;
    case 'whatsapp':
      return <WhatsAppIcon />;
    default:
      return null;
  }
};
