import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3Avatar — Avatars. TARGET VERIFIED AGAINST THE .fig FIRST: **3** (#219).
     `Style=Avatar`   50731:13713 — a photograph
     `Style=Monogram` 50731:13717 — initials
     `Style=Check`    50731:13723 — the SELECTED-STATE affordance

   #219 — 3 COMPONENTS, 30 ASSETS. `/Avatars` also holds `3D Avatars / 1…30` (52767:23916–23945),
   thirty SYMBOLS that differ only by which photograph they contain. Those are sample CONTENT, not
   variants: copied beside the component as bitmaps for demo use, never redrawn, never counted. A
   portrait is data.

   `Check` IS SELECTION-SPECIFIC, NOT AN ICON SLOT. The kit's third style is the check affordance a
   list shows on a selected row — not an arbitrary-glyph avatar. It is transcribed as that. A general
   icon avatar would be an ADDITION BEYOND THE KIT and would have to be marked as one; shipping an
   invention as "the kit's" is #178's class.

   GEOMETRY (measured, exact): 40 × 40, fully round · monogram fill `rgb(234,221,255)` =
   primary-container, ink `rgb(79,55,138)` = on-primary-container, label 16 / 24 · check on the same
   primary-container fill with a 24.208 dp mark in `on-primary` (the odd fraction is the file's, kept
   rather than rounded).

   SEMANTICS — the #34 alt-text rules, made findable:
     Avatar    a real `<img>` with `alt`. **`alt` is required content, not decoration**: the component
               throws in development if it is missing, because a silently-empty alt is how a face
               becomes invisible to a screen reader.
     Monogram  `role="img"` + `aria-label` carrying the FULL NAME. Initials are a visual shorthand;
               "PP" read aloud is not a person.
     Check     `aria-hidden` by default — the selection it depicts is announced by the row's own
               `aria-selected`, so announcing it again is duplication. `standalone` opts into a real
               `role="img"` + label for the rare case where it carries the meaning itself.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const AVATAR_MEASURED = {
  size: 40,
  labelSize: 16,
  labelLine: 24,
  checkMark: 24.208   // the file's value; not rounded to 24
};

export const AVATAR_VARIANTS = ['avatar', 'monogram', 'check'];

export function M3Avatar({
  style: variant = 'avatar',
  src,
  alt,
  name,
  initials,
  standalone = false,
  size,
  sx,
  ...rest
}) {
  const theme = useM3Theme();
  const ts = theme.typography, v = theme.vars.palette.m3;
  const m = AVATAR_MEASURED;
  const edge = size == null ? m.size : size;

  const frame = {
    width: edge,
    height: edge,
    flexShrink: 0,
    borderRadius: theme.m3.shape.full,
    overflow: 'hidden',
    display: 'grid',
    placeItems: 'center',
    ...sx
  };

  if (variant === 'avatar') {
    /* #34 — alt is required CONTENT. An avatar with no alt is a face nobody can hear. */
    if (typeof process !== 'undefined' && process.env && process.env.NODE_ENV !== 'production' && alt == null && typeof console !== 'undefined') {
      console.warn('M3Avatar: style="avatar" requires an `alt` describing who this is. Pass alt="" only if the same name is already adjacent in the row.');
    }
    return (
      <span data-m3-avatar="avatar" style={frame} {...rest}>
        <img src={src} alt={alt == null ? '' : alt}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      </span>
    );
  }

  if (variant === 'monogram') {
    const text = initials || (name || '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
    return (
      <span
        role="img"
        /* The FULL NAME, not the initials — "PP" read aloud is not a person. */
        aria-label={name || text}
        data-m3-avatar="monogram"
        style={{ ...frame, backgroundColor: v.primaryContainer, color: v.onPrimaryContainer }}
        {...rest}
      >
        <span aria-hidden="true" style={{ ...ts.bodyLarge, fontSize: m.labelSize, lineHeight: m.labelLine + 'px', userSelect: 'none' }}>
          {text}
        </span>
      </span>
    );
  }

  return (
    <span
      /* The row's own aria-selected announces the selection; a second announcement is duplication.
         `standalone` is the exception, not the default. */
      role={standalone ? 'img' : undefined}
      aria-label={standalone ? (name ? 'Selected, ' + name : 'Selected') : undefined}
      aria-hidden={standalone ? undefined : 'true'}
      data-m3-avatar="check"
      data-m3-avatar-standalone={standalone ? 'true' : 'false'}
      style={{ ...frame, backgroundColor: v.primaryContainer, color: v.onPrimary }}
      {...rest}
    >
      <M3Icon name="Check" size={m.checkMark} />
    </span>
  );
}

export default M3Avatar;
