import styles from './guide.module.css';

// The site's own cartoon guide (D-31): a young woman in a navy kurta, a sand half-apron and a saffron stitch, drawn flat with a 3 px ink outline and cut out with a paper
// sticker rim (scripts/art/cutout-guide.mjs, the six poses of docs/website/assets/prompt-pack-mascot.md, public/site/guide/). She is a GUIDE, never a speaker: no word is
// painted in the pictures and she has no name on the page (the owner's call). She is decorative (empty alt, hidden from a screen reader) and does nothing but stand
// there; a soft one-time rise comes from the site's `rise` class, and the static tier shows her at once.
//
// WHERE SHE STANDS (D-31, revised in D-34 after the owner looked at it on a laptop: she must be PART of the composition, never a picture set on the next line):
//   hero       M02 wave        on the lower-right corner of the portrait, overlapping the photo like the tent card does on the other corner
//   features   M03 point       right end of the heading, her fingertip level with the middle of the heading's line (computed from the heading's own size)
//   screens    M04 tablet      right of the heading, waist-up, dissolving at the waist
//   proof      M06 phone       standing on the rail at the right end of the dark band, holding up a phone ("Menu ki photo bhejiye")
//   cta        M05 thumbs      beside the buttons, clear of the headline, dissolving at the waist
//   faq        M02 wave        bottom-left of the section, waist-up, cropped by the section's lower edge (the left column is empty there)
// Each section's own CSS decides the place (a class passed in); this file only draws the picture.

export type GuidePose = 'front' | 'wave' | 'point' | 'tablet' | 'thumbs' | 'phone';

/** Natural size of each cut-out (public/site/guide/manifest.json): the aspect ratio the browser reserves before the file arrives. */
const SIZE: Readonly<Record<GuidePose, { w: number; h: number }>> = {
  front: { w: 504, h: 1399 },
  wave: { w: 604, h: 1398 },
  point: { w: 819, h: 1393 },
  tablet: { w: 752, h: 1436 },
  thumbs: { w: 818, h: 1438 },
  phone: { w: 566, h: 1378 },
};

const WIDTHS = [360, 720] as const;

export interface GuideProps {
  pose: GuidePose;
  /** The place and the size: a class from the section's own CSS module. */
  className?: string;
  /** The `sizes` attribute: how wide she is drawn. Default 220 px. */
  sizes?: string;
  /** Turn her around (a pointing arm toward the text it points at). */
  flip?: boolean;
  /** A waist-up figure with nothing to stand behind: her lower fifth dissolves instead of ending in a hard edge. */
  fade?: boolean;
}

export function Guide({ pose, className, sizes = '220px', flip = false, fade = false }: GuideProps) {
  const { w, h } = SIZE[pose];
  const srcSet = WIDTHS.map((width) => `/site/guide/${pose}-${width}.webp ${Math.min(width, w)}w`).join(', ');
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a small static cut-out with a baked rim: nothing for the image optimiser to add
    <img
      className={[styles.guide, flip ? styles.flip : '', fade ? styles.fade : '', className ?? ''].filter(Boolean).join(' ')}
      src={`/site/guide/${pose}-720.webp`}
      srcSet={srcSet}
      sizes={sizes}
      width={w}
      height={h}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      draggable={false}
      data-guide={pose}
    />
  );
}
