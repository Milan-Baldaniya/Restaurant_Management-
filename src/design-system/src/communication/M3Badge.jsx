import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3Badge — kit set `Badges` (figma node 51592:4768), 2 variants: size = sm | lg.
   A badge says "there is something here". No action, no state, no label beyond a count.

   Owner rulings applied:
   #40  THE COUNT IS CAPPED IN CODE, NEVER SILENTLY CLIPPED. The kit pins max-width 34 with
        overflow: hidden, so at 11 px a 4-digit count loses digits with no ellipsis and no signal —
        a silently wrong number. `max` (default 99) renders `99+` above the threshold. The 34 dp
        ceiling stays: a badge that grows pushes the layout of whatever it annotates. If a caller
        forces a longer string anyway, it ellipsises AND warns — the one thing that never happens is
        a clip you cannot see.
   #41  COLOUR IS A PROP, DEFAULTING TO ERROR (owner override). The kit hardcodes error/on-error for
        both sizes; the red-notification convention is worth keeping as the default, but `error`
        means "something is wrong", not "something is new". Bind routine counts to primary /
        secondary / tertiary and record it as a deliberate deviation.
   #42  Type follows the kit: the plain typeface (Google Sans Text) 500, 11/16 — the theme's
        labelSmall — with the kit's 0.1 px tracking, not labelSmall's 0.5.

   Accessibility (badges.md): the count must live in the accessible name of the thing being
   annotated — `aria-label="Inbox, 3 unread"`. The badge itself is aria-hidden by default so it is
   not announced twice; `announce` flips it to a live `status` for a standalone badge.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

/* Two measured values with no token behind them, named once each instead of inlined:
   the kit's large-badge ceiling, and its label tracking (ruling #42 — the typescale says 0.5). */
export const BADGE_MEASURED = { maxWidth: 34, labelTracking: '0.1px' };

const ROLES = {
  error: ['error', 'onError'],
  primary: ['primary', 'onPrimary'],
  secondary: ['secondary', 'onSecondary'],
  tertiary: ['tertiary', 'onTertiary']
};

/** Cap the display value. Exported so callers can label the annotated element with the same string. */
export function capCount(count, max = 99) {
  const n = typeof count === 'number' ? count : parseInt(count, 10);
  if (!isFinite(n)) return String(count);
  return n > max ? max + '+' : String(n);
}

export function M3Badge({
  size = 'lg',
  count = 3,
  label,
  max = 99,
  color = 'error',
  announce = false,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing;
  const v = theme.vars.palette.m3;
  const [containerRole, inkRole] = ROLES[color] || ROLES.error;

  const shared = {
    boxSizing: 'border-box',
    borderRadius: theme.m3.shape.full,
    backgroundColor: v[containerRole],
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0
  };

  /* Small — the dot. Measured: width fit-content, padding 2 dp all round, no content.
     (M3 publishes a 6 dp dot; the file's box measures 4 dp. The file wins — see README.) */
  if (size === 'sm') {
    return (
      <span
        data-m3-badge="sm"
        aria-hidden={announce ? undefined : 'true'}
        role={announce ? 'status' : undefined}
        aria-label={announce ? (label || 'New items') : undefined}
        style={{ ...shared, width: 'fit-content', padding: sp[1] / 2, ...style }}
        {...rest}
      />
    );
  }

  /* Large — the count. */
  const text = label != null ? String(label) : capCount(count, max);
  if (text.length > 3 && typeof console !== 'undefined') {
    console.warn(
      'M3Badge: "' + text + '" exceeds the ~3-character budget of the kit\'s ' + BADGE_MEASURED.maxWidth +
      ' dp ceiling and may ellipsise. Cap the value instead (ruling #40) — pass `max`, or shorten the label.'
    );
  }

  return (
    <span
      data-m3-badge="lg"
      aria-hidden={announce ? undefined : 'true'}
      role={announce ? 'status' : undefined}
      aria-label={announce ? (label || text) : undefined}
      style={{
        ...shared,
        height: sp[4],
        /* The kit's extraction freezes width at 16 (the "3" instance). The set's real behaviour is
           hug-with-bounds: min 16, max 34 — so the box grows for "99+" and stops at the ceiling. */
        minWidth: sp[4],
        maxWidth: BADGE_MEASURED.maxWidth,
        paddingInline: sp[1],
        /* The ceiling is deliberate; the ellipsis is the visible signal that the cap was bypassed. */
        overflow: 'hidden',
        ...style
      }}
      {...rest}
    >
      <span style={{
        ...theme.typography.labelSmall,
        letterSpacing: BADGE_MEASURED.labelTracking,
        fontFamily: theme.typography.fontFamily,
        color: v[inkRole],
        textAlign: 'center',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis'
      }}>{text}</span>
    </span>
  );
}

export default M3Badge;
