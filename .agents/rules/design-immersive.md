---
trigger: always_on
---

# Motion, 3D and haptics: use the `immersive-web` skill, after unslop

> **Scope (owner ruling, 2026-12-05):** this file governs product screens and is the research base. For the **public website** the owner asked for heavy motion (parallax, scrollytelling, motion graphics, Lottie, video, three.js 3D, haptics) and quality before performance, so the restrictions below (no ambient motion, no GSAP/Lenis/three.js/Lottie without approval, M3 tokens only) are lifted there and replaced by `.agents/rules/design-site.md`. Performance is improved in a later pass (Q), not by cutting creative scope.

**Every agent working on UI in this project follows this file.** When a screen needs scroll-driven motion, a pinned story, a 3D or
coverflow object, tilt, a hero scene or vibration feedback (or when someone mentions GSAP, Lenis, three.js, Lottie, Rive, Spline):

1. Run `unslop` first and get its Direction approved (`.agents/rules/design-unslop.md`).
2. Then load `immersive-web`: `.agents/skills/immersive-web/SKILL.md` (Codex, Antigravity, others) or `.claude/skills/immersive-web/SKILL.md`
   (Claude Code). It holds the tier ladder, the hard rules, the recipes, the haptics util rules and the budgets. The research behind it
   is dated 2026-12-05 in `references/research-2026-12.md`; re-check anything older than about six months.

## Where this deliberately relaxes an unslop or AGENTS default (owner ruling, 2026-12-05)

| Default | What is allowed here, and only this |
|---|---|
| Parallax and floating on scroll are slop | **Motion that answers the visitor:** scroll-scrubbed storytelling where the motion explains the product, tap springs, and a tilt of **<= 4 degrees** on one hero object (pointer, or gyro after an explicit button). **No ambient parallax, no idle drift, no loops, no auto-rotate.** |
| Bouncy overshoot is slop | Overshoot only on physical objects (a phone settling, a ticket sliding in), with the `standard` scheme (damping 0.9) via `springTransition(..., { scheme: 'standard' })` or the expressive spatial springs; text and chrome use effects springs (no overshoot) |
| No looping animation | One-shot sequences with a replay control. A real-data clock (the kitchen ticket's timer) may run, and pauses when off screen |
| A visual in every section is slop | Every visual is a real part of the product (phone with live UI, QR tent, kitchen ticket, dishes); at most two rich moments per page |
| No inline styles (`.clauderules`) | Runtime custom-property writes only (a scoped colour demo writes `seedCssVars` onto its own wrapper) |

Everything else in `design-unslop.md` and `AGENTS.md` still applies: tokens only, no colour literals, no glass, glow, blob, bento or
gradient text, sentence case (no `uppercase`), 44 px hit targets, multi-script safety, motion only through `m3-motion.js`.

Never ship, without the owner's approval and a measured budget: three.js, WebGL, Spline, `<model-viewer>`, Lottie, dotLottie, Rive,
GSAP, Lenis or any scroll-jacking. Hindi and Gujarati text is always DOM text.
