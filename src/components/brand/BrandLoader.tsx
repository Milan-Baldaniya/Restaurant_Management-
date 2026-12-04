'use client';

// Imported from its own file, not the @/design-system barrel: the loader is the first thing a guest sees, so it must not pull the whole
// component library into that route.
import type { CSSProperties } from 'react';
import { M3LoadingIndicator } from '@/design-system/src/communication/M3LoadingIndicator';
import { GLYPH } from './glyph.generated';

export const LOADER_SIZES = { lg: 96, sm: 64 } as const;

/** Room to leave below the mark (in px) for its caption, when the loader sits in the flow of a page and not on a screen of its own. */
export const LOADER_CAPTION_ROOM = 56;

/** How far the steam rises above the disc, in px, for a loader of this size (so a loader in the flow of a page can leave room for it). */
export const loaderSteamRoom = (size: keyof typeof LOADER_SIZES) => Math.round(LOADER_SIZES[size] * 0.7);

// The cloche is drawn smaller than in the artwork (where it fills 72% of the circle): the shape behind it morphs, and its narrowest forms
// (the file's own 28 x 28 shape in a 48 frame) are 58% of the frame wide, so the cloche must be narrower than that to stay inside every one.
const CLOCHE_WIDTH = 0.42; // of the disc's diameter

/** A layer drawn in a theme colour through a mask: the picture only says where, the token says what colour. */
const layer = (src: string, token: string, style: CSSProperties): CSSProperties => ({
  position: 'absolute',
  backgroundColor: `var(--md-sys-color-${token})`,
  WebkitMaskImage: `url(${src})`,
  maskImage: `url(${src})`,
  WebkitMaskRepeat: 'no-repeat',
  maskRepeat: 'no-repeat',
  WebkitMaskSize: '100% 100%',
  maskSize: '100% 100%',
  pointerEvents: 'none',
  ...style,
});

/**
 * The loading mark: the Material 3 Expressive loading indicator (a shape that morphs through seven forms while it turns, on its
 * container disc) with the Restonu icon on it.
 *
 *   disc (the indicator's container)  primary-container    the logo orange, #F7761A, in the default theme
 *   turning shape                     on-primary-container the dark that always reads on the disc (4.5:1 or better, light or dark)
 *   cloche, drawn on the shape        primary-container    the disc's own colour, so the icon is cut out of the shape, readable by
 *                                                          construction in every restaurant's colour and in dark mode
 *   steam, rising from the disc       primary-container    as in the artwork, where the steam is the circle's orange
 *
 * The page behind it is the theme's `surface`. The icon is cut from the artwork itself (scripts/gen-brand-assets.mjs), and the disc is the
 * artwork's circle: it is the same size, so the steam sits on it exactly where the artwork has it. The cloche stays upright and the
 * steam stays still while the shape turns and morphs behind the cloche, so the mark is always readable. Both layers hide from assistive
 * technology: the indicator carries the role and the name.
 *
 * The caption hangs below the mark instead of taking part in the centring, so the DISC is what sits at the middle of a full screen, whatever
 * the caption says. It keeps turning when the browser asks for reduced motion: a frozen loader reads as a hung page.
 */
export function BrandLoader({ label, caption, size = 'lg' }: { label: string; caption?: string; size?: keyof typeof LOADER_SIZES }) {
  const disc = LOADER_SIZES[size];
  const steamWidth = GLYPH.steam.widthInDiscs * disc;
  const steamHeight = (steamWidth * GLYPH.steam.height) / GLYPH.steam.width;
  const clocheWidth = CLOCHE_WIDTH * disc;
  const clocheHeight = (clocheWidth * GLYPH.cloche.height) / GLYPH.cloche.width;
  // The cloche sits where it does in the artwork, relative to the circle's centre, scaled with it.
  const clocheScale = CLOCHE_WIDTH / GLYPH.cloche.widthInDiscs;

  return (
    <div className="relative shrink-0" style={{ width: disc, height: disc }} data-testid="brand-loader">
      <div data-testid="brand-loader-mark" className="relative" style={{ width: disc, height: disc }}>
        <M3LoadingIndicator showContainer label={label} size={disc} reducedMotion={false} />
        <span
          aria-hidden="true"
          data-testid="brand-loader-steam"
          style={layer(GLYPH.steam.src, 'primary-container', {
            left: (disc - steamWidth) / 2,
            top: (disc - steamHeight) / 2,
            width: steamWidth,
            height: steamHeight,
          })}
        />
        <span
          aria-hidden="true"
          data-testid="brand-loader-cloche"
          style={layer(GLYPH.cloche.src, 'primary-container', {
            left: (disc - clocheWidth) / 2 + GLYPH.cloche.centre.x * disc * clocheScale,
            top: (disc - clocheHeight) / 2 + GLYPH.cloche.centre.y * disc * clocheScale,
            width: clocheWidth,
            height: clocheHeight,
          })}
        />
      </div>
      {caption ? (
        <p className="absolute left-1/2 top-full m-0 mt-4 w-72 max-w-[80vw] -translate-x-1/2 text-center text-m3-body-large text-on-surface-variant">{caption}</p>
      ) : null}
    </div>
  );
}
