'use client';

import * as React from 'react';
import { thumbOf, thumbSrcSet, thumbWidthOf } from '@/lib/media/thumb';

// React 19 (the one the app router runs) wants `fetchPriority`, React 18 wants `fetchpriority`: the same test next/image makes.
const FETCH_PRIORITY_PROP = typeof (React as unknown as { use?: unknown }).use === 'function' ? 'fetchPriority' : 'fetchpriority';

/** What next/image gives a `fill` image: it covers its (positioned) parent. The colour is transparent so a broken-image glyph never shows. */
const FILL_STYLE: React.CSSProperties = { position: 'absolute', height: '100%', width: '100%', left: 0, top: 0, right: 0, bottom: 0, color: 'transparent' };
const FIXED_STYLE: React.CSSProperties = { color: 'transparent' };

type GuestImgProps = Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet' | 'sizes' | 'loading' | 'onError' | 'alt' | 'style' | 'width' | 'height'> & {
  /** The picture itself (the ORIGINAL file). */
  src: string;
  alt: string;
  /** Covers the positioned parent exactly as next/image `fill` does (absolute, inset 0, 100 percent). Otherwise `width` and `height` are the picture's size, as for next/image. */
  fill?: boolean;
  width?: number;
  height?: number;
  /** How wide the picture is DRAWN (as for any `srcset`): this is what lets the browser take the small file when it is enough and the original when it is not. */
  sizes?: string;
  /** Loads at once at high priority (the first plates of the screen). Without it the picture is lazy, as next/image makes it. */
  priority?: boolean;
  /** The small file of the same picture. Left out: worked out from `src` (`thumbOf`). `null` or `false`: none, the picture is used as it is. */
  thumb?: string | null | false;
  /** Called once nothing is left to try: the small file and the original both failed to load. */
  onFailed?: () => void;
};

/**
 * A plain `<img>` for the guest menu's photos (speed program, G3). It draws what `next/image fill unoptimized` draws (the same box, the same classes, lazy by default,
 * `decoding="async"`), and adds what that component cannot: a `srcset` of the small file and the original, and a fall-back chain when a file does not load:
 *
 *   small file (the browser picks it by `sizes` and the screen's density, or the original when the screen is dense) -> the original alone -> `onFailed` (the caller draws its
 *   icon plate, as it does today for a picture that cannot load). A picture with no small file (`thumbOf` is null) is simply the original.
 *
 * An error that happens BEFORE hydration (a server-rendered `<img>` whose file 404s) never reaches React's `onError`, so on mount the element is looked at once:
 * `complete` with a `naturalWidth` of 0 is a broken picture, and the chain moves on. Never a crop, never a placeholder: the browser draws the file or nothing. After
 * `onFailed` the element is left as it is (a failed logo keeps its box), so the caller decides what replaces it.
 */
export function GuestImg({ src, alt, fill = false, width, height, sizes, priority = false, thumb, onFailed, className, ...rest }: GuestImgProps) {
  const smallFile = React.useMemo(() => (thumb === undefined ? thumbOf(src) : thumb || null), [src, thumb]);
  // `small`: the srcset of the small file and the original; then the original alone; `failed`: nothing loads. Keyed by the picture: a new `src` starts again.
  const [state, setState] = React.useState({ src, original: false, failed: false });
  const current = state.src === src ? state : { src, original: false, failed: false };
  if (state.src !== src) setState(current);

  const ref = React.useRef<HTMLImageElement>(null);
  const failedRef = React.useRef(onFailed);
  failedRef.current = onFailed;

  /** `shown` is the file that did not load (the element's `currentSrc`). */
  const fail = (shown: string) => {
    if (current.failed) return;
    if (smallFile && !current.original && (shown === smallFile || thumbWidthOf(shown) !== null)) {
      setState({ src, original: true, failed: false });
      return;
    }
    setState({ src, original: current.original, failed: true });
    failedRef.current?.();
  };

  // An error before hydration is lost to React: look once, on mount, at a picture that is already broken.
  React.useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0 && (img.currentSrc || img.getAttribute('src'))) fail(img.currentSrc || img.src);
    // Once, on mount: later errors arrive through `onError`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const withSrcSet = smallFile !== null && !current.original;
  const priorityProps = { [FETCH_PRIORITY_PROP]: priority ? 'high' : undefined } as Record<string, string | undefined>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...rest}
      {...priorityProps}
      ref={ref}
      // `loading` before `src`, `src` last: the order next/image keeps, so Safari and Firefox never fetch before `srcset` and `sizes` are set.
      loading={priority ? 'eager' : 'lazy'}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      decoding="async"
      alt={alt}
      className={className}
      style={fill ? FILL_STYLE : FIXED_STYLE}
      sizes={withSrcSet ? sizes : undefined}
      srcSet={withSrcSet ? thumbSrcSet(smallFile, src) : undefined}
      src={src}
      onError={(event) => fail(event.currentTarget.currentSrc || event.currentTarget.src)}
    />
  );
}
