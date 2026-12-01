import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { M3IconButton } from '../actions/M3IconButton.jsx';
import { M3Avatar } from '../containment/M3Avatar.jsx';
import { M3FocusRing } from '../foundations/M3FocusRing.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3SearchBar — the kit's "Search bar" set.
   TARGET VERIFIED AGAINST THE .fig FIRST: **6** symbols — State(Enabled/Hovered/Pressed) ×
   Show avatar(T/F), 52977:33897…33948. THE FILE SHIPS NO Focused OR Disabled STATE — the pinned
   set is exactly 3×2; live keyboard focus still draws M3FocusRing (standing a11y rule, same call
   as FAB's no-disabled #55).

   ANATOMY (33920/33948): 360×56 (min 360 · max 720) r28 pill, `surface-container-high`
   (rgb(236,230,240) ✓), state-layer pad 4; leading = standard icon-button 48 with the file's
   `menu` glyph; content pad-inline 20, hint 16/24 w400 ls .5 `on-surface-variant`
   (rgb(73,69,79) ✓); trailing = standard icon-button 48 `search` (the file's glyph), then
   Show avatar=True adds a 50-wide avatar target holding the 30 dp monogram M3Avatar;
   Show avatar=False instead shows a 2nd trailing icon-button 48 (the kit's default glyph —
   no override in the file).
   State layers on the pill, ink on-surface: hover .08 · pressed .10 (token scale, ruling #143).
   CLICK PHYSICS: the standing contract — layers on short2/standard, live-press short1 scale,
   pinned specimens never animate, reduced motion drops transitions only.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const SEARCH_BAR_MEASURED = {
  width: 360, minWidth: 360, maxWidth: 720, height: 56, radius: 28, pad: 4,
  contentPadInline: 20, hint: { size: 16, lh: 24, w: 400, ls: 0.5 },
  iconButton: 48, avatarTarget: 50, avatar: 30,
  glyph: { leading: 'Menu', trailing: 'Search' }
};

export const SEARCH_BAR_VARIANTS = [
  { node: '52977:33897', state: 'pressed', showAvatar: true },
  { node: '52977:33909', state: 'hovered', showAvatar: true },
  { node: '52977:33920', state: 'enabled', showAvatar: true },
  { node: '52977:33931', state: 'pressed', showAvatar: false },
  { node: '52977:33940', state: 'hovered', showAvatar: false },
  { node: '52977:33948', state: 'enabled', showAvatar: false }
];

export function verifySearchBar() {
  const nodes = new Set(SEARCH_BAR_VARIANTS.map((v) => v.node));
  const ok = SEARCH_BAR_VARIANTS.length === 6 && nodes.size === 6 &&
    new Set(SEARCH_BAR_VARIANTS.map((v) => v.state)).size === 3 &&
    new Set(SEARCH_BAR_VARIANTS.map((v) => String(v.showAvatar))).size === 2 &&
    new Set(SEARCH_BAR_VARIANTS.map((v) => v.state + ':' + v.showAvatar)).size === 6;
  return { ok, count: 6, uniqueNodes: nodes.size, states: ['enabled', 'hovered', 'pressed'], frame: '52977:33897…33948' };
}

export function M3SearchBar({
  state,
  showAvatar = true,
  hintText = 'Hinted search text',
  avatarInitial = 'A',
  reducedMotion,
  onActivate,
  onLeadingClick,
  onTrailingClick,
  node,
  ariaLabel = 'Search',
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const st = theme.m3.state, ts = theme.typography, v = theme.vars.palette.m3;
  const motion = theme.transitions;
  const m = SEARCH_BAR_MEASURED;
  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const prefersReduced = React.useMemo(() => typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false, []);
  const reduced = reducedMotion == null ? prefersReduced : !!reducedMotion;

  const pinned = state != null;
  const live = pinned ? state : pressed ? 'pressed' : hovered ? 'hovered' : 'enabled';
  const layer = live === 'enabled' ? 0 : stateOpacity(live, st);
  const transitions = reduced ? undefined
    : 'background-color ' + motion.duration.short2 + 'ms ' + motion.easing.standard +
      ', transform ' + motion.duration.short1 + 'ms ' + motion.easing.standard;
  const pressScale = !reduced && !pinned && live === 'pressed' ? 'scale(0.99)' : undefined;

  return (
    <div
      role="search"
      aria-label={ariaLabel}
      data-m3-searchbar={showAvatar ? 'avatar' : 'no-avatar'}
      data-m3-state={live}
      data-m3-node={node}
      style={{ position: 'relative', boxSizing: 'border-box', width: m.width, minWidth: m.minWidth,
        maxWidth: m.maxWidth, height: m.height, borderRadius: m.radius, overflow: 'visible',
        backgroundColor: v.surfaceContainerHigh, display: 'flex', alignItems: 'center',
        transition: transitions, transform: pressScale, ...style }}
      {...rest}
    >
      <span data-m3-state-layer={live} style={{ position: 'absolute', inset: 0, borderRadius: m.radius,
        pointerEvents: 'none', overflow: 'hidden', backgroundColor: stateLayerColor(v.onSurface, layer),
        transition: transitions }} />
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', alignSelf: 'stretch',
        flexGrow: 1, padding: m.pad, boxSizing: 'border-box' }}>
        <M3IconButton generation="standard" icon={m.glyph.leading} label="Open menu" onClick={onLeadingClick} />
        <button type="button"
          onClick={pinned ? undefined : onActivate}
          onPointerEnter={() => !pinned && setHovered(true)}
          onPointerLeave={() => !pinned && (setHovered(false), setPressed(false))}
          onPointerDown={() => !pinned && setPressed(true)}
          onPointerUp={() => !pinned && setPressed(false)}
          onFocus={() => !pinned && setFocused(true)}
          onBlur={() => !pinned && setFocused(false)}
          data-m3-searchbar-hint=""
          style={{ appearance: 'none', border: 'none', margin: 0, background: 'transparent', textAlign: 'left',
            flexGrow: 1, alignSelf: 'stretch', paddingInline: m.contentPadInline, cursor: pinned ? undefined : 'pointer',
            outline: 'none', fontFamily: ts.fontFamily, fontSize: m.hint.size, lineHeight: m.hint.lh + 'px',
            fontWeight: m.hint.w, letterSpacing: m.hint.ls + 'px', color: v.onSurfaceVariant, whiteSpace: 'nowrap',
            overflow: 'hidden', textOverflow: 'ellipsis' }}>{hintText}</button>
        <div data-m3-searchbar-trailing="" style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
          <M3IconButton generation="standard" icon={m.glyph.trailing} label="Search" onClick={onTrailingClick} />
          {showAvatar
            ? <span data-m3-searchbar-avatar="" style={{ width: m.avatarTarget, display: 'flex',
                alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <M3Avatar style="monogram" initials={avatarInitial} standalone size={m.avatar} /></span>
            : <M3IconButton generation="standard" label="More options" />}
        </div>
      </div>
      {(focused && !pinned) && <M3FocusRing radius={m.radius} over="surface" />}
    </div>
  );
}

export default M3SearchBar;
