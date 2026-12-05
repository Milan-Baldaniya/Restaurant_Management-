---
trigger: always_on
---

# Designing or redesigning any screen: use the `unslop` skill, on the Material 3 system

**Every agent working on UI in this project follows this file.** Whenever you design, redesign, polish or review a screen
(page, section, component, dialog), load the `unslop` skill first and run its process:

- Skill: `.agents/skills/unslop/SKILL.md` (Codex, Antigravity, others) or `.claude/skills/unslop/SKILL.md` (Claude Code, `/unslop`).
- Credit: unslop is by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0. The copies are unmodified; see `SOURCE.md`
  beside each. Do not edit them. Project adaptations live only in this file.

The process, in short: audit against `references/signs.md` → write the five-line **Direction** (product, character, world,
moments, signature) → **show it to the user and wait** → fix in the nine passes (spacing, color, icons, copy, type, layout,
details, visuals, motion) → run the checklist → report.

## Exception: the public website (`/`) follows `design-site.md`, not this file

On 2026-12-05 the owner rejected the first home page and asked for a new, unique, animation-rich site with its own design language. For the **public website only** (`/`, `src/site`, `src/app/(site)`): the Material 3 token rule, the "no parallax / no looping motion" motion rules and the "show the Direction and wait" step are replaced by `.agents/rules/design-site.md` (the owner delegated the decisions: "khudse hi decision lo"; the Direction is shown at gate G1 with a 24-hour silence rule). unslop's taste principles (one bright moment, deliberate copy, no template look, the 10 slop tells) still apply there. Product screens (admin, kitchen, platform, guest menu) keep everything below.

## The design system is Material 3. It decides the materials; unslop decides the taste.

The user's standing instruction is "use the M3 design system". Where unslop's `references/tokens.md` names concrete values
(hex colours, font families, lucide icons, radii, easing), **the project's M3 equivalent is used instead**. Unslop's
principles (quiet chrome, one bright moment, deliberate copy, no template look) all still apply.

| unslop says | In this project |
|---|---|
| Neutral ramp, three text roles, one accent | M3 tonal surface ladder (`surface` … `surface-container-highest`), `on-surface`, `on-surface-variant`, and `primary` as the one accent. Never a hex or rgb literal; colours come from `theme.vars.palette.m3.<role>` or the token classes (`bg-surface`, `text-on-surface-variant`). The brand seed (HCT) tints the whole ladder, so pick the seed from the direction's world. |
| Hairline borders | `outline-variant` |
| Icons: lucide, 16/18px, 1.5 stroke | `EntIcon` / `M3Icon` (Material Symbols Rounded, the 412-glyph kit map), one size per context, never a raw `<span class="material-symbols-*">` and never emoji. The font is a self-hosted subset of only the glyphs the code uses (`public/fonts/`): **after adding any icon, run `npm run icons`** (`npm run icons:check` verifies; `tests/e2e/icons.spec.ts` fails if an icon renders as text) |
| Type families from the token table | The M3 type scale (`--md-sys-typescale-*`). Roboto Flex for the interface; Roboto Serif (`--md-ref-typeface-brand`) is allowed for large hero headlines only; Noto Sans Devanagari and Gujarati for `hi` and `gu`. Weights 400 and 500, 600 only for emphasis |
| "Not everything is a pill"; nested radius | Use the M3 shape steps (`rounded-m3-*`, `--md-sys-shape-corner-*`). M3 buttons and chips are full-radius by system design; cards use `corner-large`, sheets and dialogs `corner-extra-large`. Still do the nested-radius math with the M3 steps |
| 4px spacing scale | The M3 spacing tokens are already a 4dp grid. Use them, with no one-off values |
| Easing `cubic-bezier(0.22,1,0.36,1)` and fixed durations | M3 motion helpers only (`effectsTransition`, `spatialTransition`, `curveTransition`, `springTransition` in `src/design-system/src/foundations/m3-motion.js`). No looping animation, no `transition-all`, nothing for reduced-motion users (the helpers handle it). Prefer effects over spatial springs on chrome |
| Depth: surface steps and hairlines | M3 elevation tokens (`shadow-m3-*`); tonal surface steps first |
| Generated hero image | No image tool is connected in this project. Build moments in code from tokens, with plausible mock data, or leave a plain, empty surface-step slot and put the prompt in the report |
| Loading indicator | `M3LoadingIndicator` (kit-faithful: seven real Material 3 Expressive shapes morphing along paths while turning). Import it from its own file (`@/design-system/src/communication/M3LoadingIndicator`). **Never `EntLoadingIndicator`**, which is only an approximation (one square changing its corners). Loading and progress indicators keep moving under `prefers-reduced-motion` (pass `reducedMotion={false}`; `tokens/base.css` exempts `role="progressbar"` from the 1ms clamp), because a frozen indicator reads as a hung page. |
| 44px "touch" row height | **44px minimum hit target on every control** (stricter than the design system's 40dp button exemption) |

Also hold to the existing rules in `AGENTS.md` and `.clauderules`: no colour literals, composition over reinvention, sentence case,
accessible names, `data-testid` on the elements tests need, and multi-script safety (no `nowrap` on labels, no tracking on
`hi`/`gu`, Western digits for numbers, content must survive +30-100% text length).

## Do not

- Do not add effects the skill calls out as trend-swaps: glass or frosted panels, grain, noise, neon, glows, mesh or blob
  backgrounds, bento grids, gradient text. They are slop even when built from tokens.
- Do not invent claims, ratings, customer counts or features. Mock data must look real and be clearly the `demo` restaurant.
- Do not skip the direction gate. Showing the audit and the direction, then waiting for the user, is part of the process
  here, and so is one approval per page before moving on.
