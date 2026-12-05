# Progress log (append-only; RESUME-HERE shows only the last 3 entries)

## 2026-12-05 | P0.1 | docs skeleton
- Before: v1 one-page site was built and pushed (`4e9fe53`..`93021aa`), rejected by the owner ("AI slop": phone-mockup hero, no creativity/animation/haptics, bad navbar, English not Hinglish, demo links unwanted), removed (`3eb5de8`); `/` is blank + noindex.
- Plan v2 approved after: RasoiDesk code-level teardown, pins/Dribbble/sites scouting, AI-tools/India-law research, an independent critique of the plan, and the owner's answers (live WIP, quality before performance, no real shoot, five skills + `D:\dev\3D-Styles-Pack`). Reviewer-driven changes are listed in `PLAN.md` section 0.
- Done: created `docs/website/` (PLAN, RESUME-HERE, decisions, owner brief verbatim, references, research), moved the old `docs/09-website.md` to `research/v1-attempt-notes.md` and left a stub, `.gitignore` for third-party material, AGENTS.md pointers.
- Findings that changed the plan: the three Pinterest pins are AI-generated concept clips (not real sites); Python 3.13 exists on this machine (I had said it did not); HyperFrames needs Node >= 22.19 (machine has 22.14) and ffmpeg (absent); Google AI Pro in India keeps a visible watermark on AI images/video; ChatGPT Plus has no video (Sora closed).
- Next: P0.2 rules + skill, P0.3 tools (ask permission).

## 2026-12-05 | P0.2 | rules + skill, and the reset rehearsal
- Done: `.agents/rules/design-site.md` (owner rulings, still-binding rules, quality bar + 10 slop tells, AI-media rules, DoD); scope notes in `design-unslop.md`, `design-immersive.md`, both `immersive-web` SKILL.md copies; new skill `restonu-site-craft` in `.claude/skills` and `.agents/skills`.
- Reset rehearsal (fresh agent read only AGENTS.md + RESUME-HERE): it found the next action correctly but listed real gaps: no rule precedence, D-01 vs D-06 contradiction, the SHA test would always fire, undefined terms (G0/L0/RasoiDesk nav morph/order-tracker nav/8-s clips/five skills), watermark and "who runs the AI tools" unclear, dense paragraphs, the Material 3 export text at the top of AGENTS.md. Fixed: precedence section + glossary + one-item-per-line RESUME-HERE, site pointer moved to the top of AGENTS.md, SHA stamp now "last commit touching src/", D-01a and D-A07 logged.
- P0.3 started: FFmpeg 9.1 installed with winget (`Gyan.FFmpeg`; the shell needs a restart or `%LOCALAPPDATA%\Microsoft\WinGet\Links` on PATH).
