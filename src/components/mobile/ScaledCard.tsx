import React, { useLayoutEffect, useRef, useState } from 'react';
import { fitCardScale } from '../../utils/publications';

/** Inner width of the card on desktop: same width, same line breaks. */
const CARD_LAYOUT_WIDTH = 418;
/**
 * The card sizes its text in `cqi`, which without a query container means the window width. This wrapper is a
 * container as wide as a desktop window, so on a phone the text gets the desktop size.
 */
const DESKTOP_WINDOW_WIDTH = 1280;

interface ScaledCardProps {
  /** Height divided by width. */
  ratio: number;
  /** Lets the card grow past its layout size to fill a larger box. */
  canEnlarge?: boolean;
  children: React.ReactNode;
}

/** Lays the card out as on desktop and scales it to the space left on screen, so both export the same PNG. */
export const ScaledCard: React.FC<ScaledCardProps> = ({ ratio, canEnlarge = false, children }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const cardHeight = CARD_LAYOUT_WIDTH * ratio;

  useLayoutEffect(() => {
    const element = boxRef.current;
    if (!element) return;
    const measure = () => setBox({ width: element.clientWidth, height: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const scale = fitCardScale(box, { width: CARD_LAYOUT_WIDTH, height: cardHeight }, canEnlarge ? Infinity : 1);

  return (
    <div ref={boxRef} className="relative min-h-0 flex-1 overflow-hidden">
      <div
        className="desktop-card pointer-events-none absolute left-1/2 top-1/2"
        style={{
          width: DESKTOP_WINDOW_WIDTH,
          height: cardHeight,
          containerType: 'inline-size',
          transform: `translate(-50%, -50%) scale(${scale})`,
        }}
      >
        <div className="pointer-events-auto mx-auto shadow-card" style={{ width: CARD_LAYOUT_WIDTH }}>
          {children}
        </div>
      </div>
    </div>
  );
};
