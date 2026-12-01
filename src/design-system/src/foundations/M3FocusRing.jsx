import * as React from 'react';
import { useM3Theme } from './useM3Theme.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3FocusRing — the focus indicator, as a primitive rather than a thing each component remembers.

   WHY THIS EXISTS. A missing focus ring has now been found three times — #171 (hour cell), #217 (switch,
   where the ring was present but drawn around the wrong box), #224 (list row, none at all). Three
   occurrences is not three slips; it is an authoring habit that does not include the ring. Checks F1/F2
   caught every one, but a check that keeps catching the same defect is documenting a gap, not closing
   it. So the ring now comes WITH interactivity: a component asks for one and gets it, correctly shaped,
   correctly coloured, correctly marked. F1/F2 stay as the safety net for components that bypass this.

   THREE THINGS IT GETS RIGHT THAT HAND-AUTHORING KEPT GETTING WRONG:

   1. WHICH BOX. #217's ring was drawn around the control's 48 dp target box when the kit draws it around
      the 52 × 32 TRACK — visibly wrong, and F1/F2 both passed because they ask whether a ring exists and
      whether it contrasts, never what it encloses. `inset` is therefore explicit and required-by-habit:
      a negative inset grows the ring beyond the element, positive shrinks it inside.

   2. WHICH COLOUR. A ring is painted on whatever is behind it. On an unfilled control that is the
      surface, so `secondary` clears 3:1; on a FILLED control it is the fill, and `secondary` on primary
      measures 1.3:1 — the defect F2 caught on the hour cell. `over` names what the ring sits on and the
      colour follows it, so the contrast is right by construction instead of by luck.

   3. THAT IT IS IDENTIFIABLE. Components legitimately carry borders at rest — the period selector's
      divider, the list row's rule. A detector that infers "has a border ⇒ has a focus ring" reports a
      ring on every enabled control (#181). Every ring from here carries `data-m3-focus-ring`.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export function M3FocusRing({ visible = true, inset = 0, radius, over = 'surface', color, width, style }) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, v = theme.vars.palette.m3;
  if (!visible) return null;
  /* On a filled container the ring is seen against that fill, so it takes the fill's ON-colour;
     on bare surface it takes `secondary`. Either way it is a token, never a picked colour.

     #268 — CONTAINER ROLES WERE MISSING, and their absence was invisible until a component put a ring
     on one. `over` accepted only base roles, so a caller with a *-container fill had no correct value
     and fell through to `secondary`. The list row's selected fill is tertiary-container; in light high
     contrast that container is DARK (#6B2F45) while secondary is also dark (#27174E) — 1.61:1, a ring
     that vanishes on the surface it is meant to mark. F2 caught it in that one scheme, which is why
     every check runs in all four. */
  const ON = {
    surface: v.secondary,
    primary: v.onPrimary, secondary: v.onSecondary, tertiary: v.onTertiary, error: v.onError,
    primaryContainer: v.onPrimaryContainer, secondaryContainer: v.onSecondaryContainer,
    tertiaryContainer: v.onTertiaryContainer, errorContainer: v.onErrorContainer,
    surfaceVariant: v.onSurfaceVariant,
    /* #268 follow-up (Snackbar): inverse fills need a ring that clears on THEM. */
    inverseSurface: v.inverseOnSurface
  };
  const ink = color || ON[over] || v.secondary;
  return (
    <span
      aria-hidden="true"
      data-m3-focus-ring=""
      style={{
        position: 'absolute',
        inset: inset,
        borderRadius: radius == null ? theme.m3.shape.extraSmall : radius,
        border: (width == null ? sp[1] / 2 : width) + 'px solid ' + ink,
        pointerEvents: 'none',
        ...style
      }}
    />
  );
}

/* useFocusRing — the state half. A component that wants a ring wires these handlers and renders
   <M3FocusRing visible={focusRing.visible} …/>; `pinned` lets a spec sheet force the state without
   faking a real focus, which is how the proof boards render a focused body at rest. */
export function useFocusRing(pinnedState) {
  const [focused, setFocused] = React.useState(false);
  const pinned = pinnedState === 'focused';
  return {
    visible: pinned || focused,
    handlers: {
      onFocus: (e) => { if (!e.target.matches || e.target.matches(':focus-visible')) setFocused(true); },
      onBlur: () => setFocused(false)
    }
  };
}

export default M3FocusRing;
