import styles from './guide.module.css';

// The site's own cartoon guide (D-31): a young woman in a navy kurta, a sand half-apron and a saffron stitch, drawn flat with a 3 px ink outline and cut out with a paper
// sticker rim (scripts/art/cutout-guide.mjs, the six poses of docs/website/assets/prompt-pack-mascot.md, public/site/guide/). She is a GUIDE, never a speaker: no word is
// painted in the pictures and she has no name on the page (the owner's call). She is decorative (empty alt, hidden from a screen reader) and does nothing but stand
// there; a soft one-time rise comes from the site's `rise` class, and the static tier shows her at once.
//
// WHERE SHE STANDS (decided in D-31, one pose per place, never two on one screen):
//   hero       M02 wave        bottom-left of the hero copy (laptop) / on the portrait's lower-right corner (phone)
//   features   M03 point       right end of the heading, turned to point at it; full body, standing on the grid gap above the cards
//   screens    M04 tablet      bottom-right of the Screens block, waist-up, peeking over the section's lower edge
//   proof      M06 phone       standing on the rail at the right end of the dark band, holding up a phone ("Menu ki photo bhejiye")
//   cta        M05 thumbs      bottom edge of the closing band, between the buttons and the portrait
//   faq        M01 front       right end of the heading, standing on the hairline above the questions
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
}

export function Guide({ pose, className, sizes = '220px', flip = false }: GuideProps) {
  const { w, h } = SIZE[pose];
  const srcSet = WIDTHS.map((width) => `/site/guide/${pose}-${width}.webp ${Math.min(width, w)}w`).join(', ');
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a small static cut-out with a baked rim: nothing for the image optimiser to add
    <img
      className={[styles.guide, flip ? styles.flip : '', className ?? ''].filter(Boolean).join(' ')}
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
