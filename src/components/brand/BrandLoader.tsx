'use client';

// Imported from its own file, not the @/design-system barrel: the loader is the first thing a guest sees, so it must not pull the whole
// component library into that route.
import { M3CircularProgress } from '@/design-system/src/communication/M3CircularProgress';
import { BrandIcon } from './BrandIcon';

// The ring is the system's own Material 3 circular progress (it scales its whole artwork, so the stroke is about a tenth of the ring);
// the icon is sized to sit inside the ring's inner circle, diagonal included, with a little air.
export const LOADER_SIZES = {
  lg: { ring: 96, icon: 54 },
  sm: { ring: 64, icon: 36 },
} as const;

/** Room to leave below the mark (in px) for its caption, when the loader sits in the flow of a page and not on a screen of its own. */
export const LOADER_CAPTION_ROOM = 56;

/**
 * The loading mark: the Restonu icon exactly in the middle of an indeterminate ring. Both sit on one centre (a grid with a single cell), so
 * the icon cannot drift if the ring is resized. The caption hangs below the mark instead of taking part in the centring, so the MARK is what
 * sits at the middle of a full screen, whatever the caption says or however many lines it needs in another language.
 *
 * It keeps turning when the browser asks for reduced motion: a frozen loader reads as a hung page (the ring is small and slow, the
 * essential kind of motion).
 */
export function BrandLoader({ label, caption, size = 'lg' }: { label: string; caption?: string; size?: keyof typeof LOADER_SIZES }) {
  const s = LOADER_SIZES[size];
  return (
    <div className="relative shrink-0" style={{ width: s.ring, height: s.ring }} data-testid="brand-loader">
      <div className="grid h-full w-full place-items-center" data-testid="brand-loader-mark">
        <div style={{ gridArea: '1 / 1' }}>
          <M3CircularProgress label={label} size={s.ring} reducedMotion={false} />
        </div>
        <div style={{ gridArea: '1 / 1' }} className="flex items-center justify-center">
          <BrandIcon height={s.icon} />
        </div>
      </div>
      {caption ? (
        <p className="absolute left-1/2 top-full m-0 mt-4 w-72 max-w-[80vw] -translate-x-1/2 text-center text-m3-body-large text-on-surface-variant">{caption}</p>
      ) : null}
    </div>
  );
}
