import { RefObject, useLayoutEffect, useState } from 'react';
import { findFittingScale, FitOptions, hidesALine } from '../utils/fitText';

const SCALE_VARIABLE = '--fit-scale';

/**
 * Shrinks a line-clamped text block until it fits its line limit, so the card never cuts a
 * headline with an ellipsis. The element must size its font with `calc(<size> * var(--fit-scale, 1))`.
 * Re-measures when `deps` change, when web fonts finish loading and when the card is resized.
 */
export function useFitScale(ref: RefObject<HTMLElement>, deps: unknown[], options?: FitOptions): number {
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    let cancelled = false;

    const fit = () => {
      if (cancelled) return;
      const next = findFittingScale((candidate) => {
        element.style.setProperty(SCALE_VARIABLE, String(candidate));
        const { lineHeight, fontSize } = getComputedStyle(element);
        return hidesALine(element.scrollHeight, element.clientHeight, parseFloat(lineHeight) || parseFloat(fontSize) * 1.2);
      }, options);
      element.style.setProperty(SCALE_VARIABLE, String(next));
      setScale(next);
    };

    fit();
    document.fonts?.ready.then(fit).catch(() => undefined);
    // `ready` may already be resolved when this text is the first to use its font (a template change starts the
    // download), so the exact font is requested and the text is measured again once it arrives.
    const { fontStyle, fontWeight, fontSize, fontFamily } = getComputedStyle(element);
    document.fonts
      ?.load(`${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`, element.textContent || undefined)
      .then(fit)
      .catch(() => undefined);
    // A web font that finishes loading later changes the text width.
    document.fonts?.addEventListener?.('loadingdone', fit);
    // Font sizes use cqi units, which follow the viewport when no container is declared,
    // so the text can grow on a window resize even when the card keeps its width.
    window.addEventListener('resize', fit);

    // The width of the text changes with the card and also while the panel padding animates after a template
    // change. Only the width is compared, because the height changes while fitting.
    let lastWidth = element.clientWidth;
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (element.clientWidth === lastWidth) return;
            lastWidth = element.clientWidth;
            fit();
          })
        : null;
    observer?.observe(element);

    return () => {
      cancelled = true;
      document.fonts?.removeEventListener?.('loadingdone', fit);
      window.removeEventListener('resize', fit);
      observer?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return scale;
}
