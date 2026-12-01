import * as React from 'react';
import { useM3Theme } from '../../foundations/useM3Theme.js';
import { M3AppBarAction } from './M3AppBarAction.jsx';
import { stateLayerColor, stateOpacity } from '../../foundations/m3-state-layer.js';
import { effectsTransition, spatialTransition } from '../../foundations/m3-motion.js';

/* M3AppBarSearchField — the search block that replaces the title in `configuration="search"`.
   Kit sets: .Building Blocks/Flat/Search bar - Modified and .Building Blocks/On-scroll/Search,
   each with alignment = centered | left aligned.

   Ruling #39 applies here too: `elevation` is a FILL change, never a shadow. The field itself sits
   on surface-container-high; on-scroll raises it to surface-container-highest so it stays legible
   once the bar behind it has filled. */
export function M3AppBarSearchField({
  elevation = 'flat',
  alignment = 'centered',
  placeholder = 'Search product',
  showLeadingIcon = false,
  showTrailingIcon = false,
  trailingIcon = 'Mic',
  state = 'enabled',
  stretch = false,
  onChange,
  value,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing;
  const st = theme.m3.state;
  const onScroll = elevation === 'on-scroll';
  const disabled = state === 'disabled';

  const fill = onScroll
    ? theme.vars.palette.m3.surfaceContainerHighest
    : theme.vars.palette.m3.surfaceContainerHigh;

  return (
    <div
      style={{
        flexGrow: 1,
        minWidth: 0,
        alignSelf: 'stretch',
        display: 'flex',
        justifyContent: alignment === 'centered' ? 'center' : 'flex-start',
        ...style
      }}
      {...rest}
    >
      <div
        style={{
          flexGrow: 1,
          minWidth: 0,
          /* Standalone the field is a 56 dp search bar; inside a 64 dp app bar row it fills the row
             the way the kit's wrapper does (height: auto, align-self: stretch). */
          height: stretch ? '100%' : sp[14],
          display: 'flex',
          alignItems: 'center',
          gap: sp[1],
          paddingInline: sp[1],
          boxSizing: 'border-box',
          borderRadius: theme.m3.shape.full,
          backgroundColor: fill,
          backgroundImage: 'linear-gradient(' +
            stateLayerColor(theme.vars.palette.m3.onSurface, stateOpacity(state, st)) + ', ' +
            stateLayerColor(theme.vars.palette.m3.onSurface, stateOpacity(state, st)) + ')',
          outline: state === 'focused'
            ? theme.vars.palette.m3.secondary + ' solid ' + sp[1] / 2
            : 'none',
          opacity: disabled ? st.disabledContent : 1,
          transition: effectsTransition(theme, 'background-color')
        }}
      >
        {showLeadingIcon
          ? <M3AppBarAction icon="Search" label="Search" state={state === 'enabled' ? 'enabled' : state} />
          : <span style={{ width: sp[3], flexShrink: 0 }} />}
        <span
          style={{
            ...theme.typography.bodyLarge,
            flexGrow: 1,
            minWidth: 0,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            color: value ? theme.vars.palette.m3.onSurface : theme.vars.palette.m3.onSurfaceVariant
          }}
        >
          {value || placeholder}
        </span>
        {showTrailingIcon
          ? <M3AppBarAction icon={trailingIcon} label={trailingIcon} state={state === 'enabled' ? 'enabled' : state} />
          : <span style={{ width: sp[3], flexShrink: 0 }} />}
      </div>
    </div>
  );
}
export default M3AppBarSearchField;
