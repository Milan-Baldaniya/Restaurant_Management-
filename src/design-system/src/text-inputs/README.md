# Text inputs

M3 group: Text inputs — one component, `M3TextField` (final IA run 2026-08-17; formerly textfields/).

## M3TextField — 120 / 120 (the full cross product) — core set CLOSED, #196 fold queued

Style ×2 × State ×5 × Text config ×3 × Leading ×2 × Trailing ×2 (52798:24374…25720) — for once the
axes really do multiply out, and the enumeration proves it rather than assumes it.

Receipts: 210×56 r4, supporting row 20 (pad 4/16, 12/16). Label 16/24 resting → 12/16 floating
(outlined floats onto a `surface` chip — the notch). Outlined borders 1px `outline` / 1px
`on-surface` hovered / 3px `primary` focused / 1px `error` / .12 disabled. Filled:
`surface-container-highest`, bottom indicator 1px **on-surface** (the file's own fill, P2) → 3px
primary focused, .08 hover layer, disabled .04/.38. Trailing `Cancel`; error swaps in `Error` +
error ink. Live mode is a REAL input: focus floats the label, typing fills the value; label and
input share an id pair.

```jsx
<M3TextField variant="outlined" label="Email" leadingIcon trailingIcon
  supportingText="We never share it" onChange={setEmail} />
```

**#196 (resolved 2026-08-16):** `M3DateTextField` derives its measured table from `TEXTFIELD_MEASURED`
(one source of truth); `M3TimeField` ruled a picker building block (52949:*) that does not fold.
Both dependent picker boards RC-re-captured green.
