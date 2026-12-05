import type { CSSProperties } from 'react';
import { loadManifest, plateView } from './manifest';
import { StandIn } from './StandIn';
import styles from './art.module.css';

// A still ("plate") of the public website: <Plate slot="a11_plate_empty" alt="..." />. A SERVER component (no hooks, no handlers): it looks the slot up in the
// art manifest (scripts/art/ writes it) and renders a <picture> with AVIF and WebP `srcset`s, the tiny blurred LQIP as the background while the picture
// loads, and explicit width and height plus a matching aspect-ratio, so the page never shifts when the picture arrives.
//
// A slot that has no file yet (the owner has not made it, or the manifest is missing) renders a stand-in instead: a flat neutral block of the same
// shape (9:16 unless `standInAspect` says otherwise). In development and in the hidden labs (`lab`) the block names its slot; in production it is
// just the flat block. `hasSlot(slot)` (manifest.ts) says which of the two will be drawn. See StandIn.tsx and docs/website/assets/art-pipeline.md.

export interface PlateProps {
  /** The slot id: the source file's name in lower case without the extension, for example `a11_plate_empty` (from A11_plate_empty.png). */
  slot: string;
  /** What the picture shows, in the page's Hinglish where it is read aloud. Pass "" for a purely decorative picture. */
  alt: string;
  /** The picture is above the fold (the hero): load it at once and at high priority instead of lazily. */
  priority?: boolean;
  /** The `sizes` attribute: how wide the picture is drawn at each viewport width. Default "100vw". */
  sizes?: string;
  className?: string;
  /** Inline style for the box around the picture (the stand-in takes it too), merged over the aspect-ratio and the LQIP background it sets itself. */
  style?: CSSProperties;
  /** Pass true inside a hidden /lab page so a stand-in names its slot even in production. */
  lab?: boolean;
  /** CSS aspect-ratio of the stand-in (the real picture uses its own). Default "9 / 16". */
  standInAspect?: string;
}

export function Plate({ slot, alt, priority = false, sizes = '100vw', className, style, lab = false, standInAspect }: PlateProps) {
  const view = plateView(loadManifest(), slot);
  if (!view) return <StandIn id={slot} kind="slot" alt={alt} className={className} style={style} lab={lab} aspect={standInAspect} />;

  return (
    <span
      className={[styles.frame, className].filter(Boolean).join(' ')}
      // A picture with transparency (a cut-out object) has no LQIP and no flat fill behind it: the plate it sits on must show through.
      style={{
        aspectRatio: `${view.width} / ${view.height}`,
        backgroundImage: view.lqip && !view.hasAlpha ? `url("${view.lqip}")` : undefined,
        backgroundColor: view.hasAlpha ? 'transparent' : undefined,
        ...style,
      }}
      data-art-slot={slot}
    >
      <picture>
        {view.avif ? <source type="image/avif" srcSet={view.avif} sizes={sizes} /> : null}
        {view.webp ? <source type="image/webp" srcSet={view.webp} sizes={sizes} /> : null}
        {/* A plain <img>: the files are already resized and encoded by scripts/art, so the image optimiser has nothing to add. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className={styles.img}
          src={view.src}
          width={view.width}
          height={view.height}
          alt={alt}
          sizes={sizes}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : undefined}
        />
      </picture>
    </span>
  );
}
