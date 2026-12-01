# HANDOFF — the two items this environment cannot verify

For Claude Code (or any dev shell). Completing both flips Engineering source of truth 2 → 3 and
removes the last mandatory-review boundary in `AI Readiness Audit.html` §0.

## 1. Compile the npm package (never yet run)

```bash
cd templates/npm-package
npm install
npx tsc --noEmit        # the whole test: zero errors = gate passed
npm run build           # tsup — emits dist/
```

Acceptance: `tsc --noEmit` exits 0; `dist/` contains ESM + d.ts; `npm pack --dry-run` lists no
stray files. Fix type errors in `src/` only — the browser tree (`library/src`) is proven separately
by the compiled bundle and proof boards; do not "fix" it to satisfy the package build.

## 2. Swap hand-built date/time pickers to @mui/x

```bash
npm install @mui/x-date-pickers
```

Replace the package's picker exports with `@mui/x-date-pickers` (`DatePicker`, `TimePicker`) themed by
`src/theme/theme.ts`; keep the library's M3 pickers (`M3ModalDatePicker` etc.) as the browser-bundle
implementations — they are kit-measured proofs, not the production runtime. Acceptance: pickers render
under the M3 theme in both schemes; keyboard + a11y behavior matches the contracts in
`design-system.json` (M3ModalDatePicker / M3InputTimePicker entries).

## Afterwards

Record the run as a release entry in `design-system/LEDGER.md` (§ Releases), bump `design-system.json`
version (minor), and update `AI Readiness Audit.html` §0: Engineering 2 → 3, boundary removed.
