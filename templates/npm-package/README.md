# @enterprise/m3

The production npm package for the Enterprise M3 Design System — 45 components and the M3 theme,
built on `@mui/material`.

## Install

```sh
npm install @mui/material @emotion/react @emotion/styled @mui/icons-material react react-dom
```

## Use

```tsx
import { EntThemeProvider, EntButton, EntTextField, EntCard } from '@enterprise/m3';

export function App() {
  return (
    <EntThemeProvider mode="light">
      <EntCard variant="outlined">
        <EntTextField label="Customer" value={value} onChange={onChange} />
        <EntButton variant="filled" icon="save">Save invoice</EntButton>
      </EntCard>
    </EntThemeProvider>
  );
}
```

`EntThemeProvider` is the only entry point — it installs the M3 colour schemes, typescale, shape,
state and motion tokens. Nothing below it needs a theme prop. `mode` accepts `light`, `dark`,
`light-high-contrast` and `dark-high-contrast`.

## What's in it

| Group | Components |
| --- | --- |
| Icon | `EntIcon` |
| Actions | `EntButton` · `EntIconButton` · `EntFab` · `EntExtendedFab` · `EntFabMenu` · `EntSegmentedButtons` · `EntSplitButton` · `EntButtonGroup` |
| Selection | `EntCheckbox` · `EntRadio` · `EntRadioGroup` · `EntSwitch` · `EntSlider` · `EntChip` · `EntChipGroup` |
| Inputs | `EntTextField` · `EntSearch` · `EntMenu` · `EntDatePicker` · `EntTimePicker` |
| Containment | `EntCard` · `EntCardHeader` · `EntCardActions` · `EntDialog` · `EntDivider` · `EntSideSheet` · `EntBottomSheet` · `EntCarousel` |
| Navigation | `EntAppBar` · `EntBottomAppBar` · `EntNavigationRail` · `EntNavigationBar` · `EntNavigationDrawer` · `EntTabs` · `EntTabPanel` · `EntToolbar` · `EntBadge` |
| Lists | `EntList` · `EntListItem` · `EntListSubheader` |
| Communication | `EntSnackbar` · `EntTooltip` · `EntProgress` · `EntLoadingIndicator` |

Every component exports a matching `<Name>Props` interface. Both are re-exported from the package
root and from `./components`.

## Rules that are baked in

- **M3 vocabulary, not MUI's.** `variant="filled" | "tonal" | "elevated" | "outlined" | "text"` —
  never `"contained"`. The wrapper maps to MUI underneath.
- **Tokens, not values.** `sx` overrides must use themed values; raw hex, px, ms or cubic-bezier is
  a lint error. Component *geometry* is the documented exception — M3 publishes dp numbers, not
  tokens, for heights and paddings.
- **Touch targets.** Selection controls and icon buttons carry a real 48dp target. Buttons (40dp) and
  chips (32dp) keep M3's own heights, which pass WCAG 2.2 AA's 24×24 minimum. This is a deliberate,
  recorded exception — see the design system's Phase 1 verification log.

## Provenance

Generated from the design system sources — `components/<group>/<Name>.jsx` and `<Name>.d.ts`. Fix
bugs there and regenerate; edits made here are lost on the next port.

Two things to know before shipping:

1. `forwardRef` components are typed `forwardRef<any, XProps>`. Ref element types are permissive
   and can be narrowed per component.
2. `EntDatePicker` and `EntTimePicker` are built from MUI `Paper` / `Dialog` / `ButtonBase`. Swap
   them for `@mui/x-date-pickers` in production.
