# Fidelity harness

Re-runs the evidence behind [`src/design-system/docs/PORT-LEDGER.md`](../../src/design-system/docs/PORT-LEDGER.md): render the
**source** design system in a real browser, render the **port** in the same states, and compare.

Requires Chrome (Playwright uses `channel: 'chrome'`; its own browser download is not needed) and network on the first run
(unpkg React/MUI/Babel and Google Fonts — every response is then cached in `$FIDELITY_OUT/netcache`, so reruns are offline and deterministic).

| Env var | Default | Meaning |
|---|---|---|
| `DS_SOURCE` | `D:/dev/design system/Enterprise M3 Design System` | the source design-system folder (read-only; never modified) |
| `FIDELITY_OUT` | `.fidelity-out/` (git-ignored) | baseline PNGs/JSON, port captures, reports |
| `PORT_BASE` | `http://127.0.0.1:3100` | where the port is served (token parity) |

```bash
npm run build && npx next start -p 3100              # serve the port

# 1  the oracle: source kit (15 states) + 8 templates (30 prop states), x 4 modes = 180 renders
node scripts/fidelity/capture-source.cjs
# 1b validate the harness itself: default light renders vs the source's own .thumbnail files
node scripts/fidelity/capture-source.cjs --only templates --thumb --modes light --out .fidelity-out/baseline-thumb
node scripts/fidelity/compare-thumbs.cjs .fidelity-out/baseline-thumb

# 2  the port, same states (drives /design-system/embed?item=…&mode=…&p=…)
node scripts/fidelity/capture-port.cjs --base http://127.0.0.1:3100 --out .fidelity-out/port

# 3  pixel diff + landmark geometry + computed styles; per-group and per-mode summary
node scripts/fidelity/compare.cjs .fidelity-out/baseline .fidelity-out/port --out .fidelity-out/port/report.json
node scripts/fidelity/summarize.cjs .fidelity-out/port/report.json [filter]

# 4  the source's own audit (audit/verifyCompliance.js) on both sides
node scripts/fidelity/compliance-compare.cjs .fidelity-out/baseline .fidelity-out/port --only kit|templates

# 5  tokens, colour literals, readme paths
node scripts/fidelity/token-parity.cjs                # every --md-sys-*/--md-ref-* var, 4 modes, source vs port
node scripts/fidelity/literal-sweep-port.mjs          # the source's own literal-sweep classifier over the port
node scripts/fidelity/readme-paths.cjs                # readme path references vs the source tree
```

`probe-findings.cjs` (one audit rule on one item, port or `--source`) and `probe-hit.cjs` (real hit areas of sub-48dp buttons) are
the diagnostics used to chase individual findings.

## Read the numbers with these caveats
- Captures emulate `prefers-reduced-motion`, which collapses durations; the audit's `motion/duration` rule is therefore **excluded** (it
  flags the emulation, not the components).
- In the **source templates the `M3*` components never follow dark / high-contrast** (nothing emits the `--md-palette-*` variables, so they
  fall back to their light values). For those states the baseline is not a valid oracle and pixel diffs are expected; the port is checked
  by geometry, colour roles and contrast instead. Light mode is valid everywhere.
- The audit exempts 40dp buttons / chips / tabs / toggle buttons by MUI class name (project policy, `.clauderules` §5). `capture-port.cjs`
  tags the port's equivalent `M3*` families with the same classes before auditing (`EXEMPT_MAP`); nothing else is exempted.
