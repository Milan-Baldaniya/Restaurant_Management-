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

## 2026-12-05 | P0.3 (part) + G0 board + Frame Lab
- Tools: FFmpeg 9.1 via winget (libx264, VP9, animated WebP present); portable Node 22.23.5 in D:/dev/tools/node22 (SHA256 verified; global Node untouched); HyperFrames doctor: Node, FFmpeg, FFprobe, Chrome OK, telemetry disabled; free RAM only ~0.8 GB of 15.7 GB (renders and 3D work need other apps closed). Five skill repos cloned to D:/dev/tools/skills-src at threejs-skills 0e18186, claude-video 03ceb42, rea-video 93fd51c, cinematic-skills 0e5b3fe, anthropics/skills c82f95b; a read-only security review runs before any install.
- Frame Lab built (`scripts/framelab/framelab.mjs`: prepare / window / zoom). Ran it on the three Pinterest MP4s and read all overview sheets: `references/pins-frame-analysis.md` (object-metamorphosis across 3 scroll sections, hold/move rhythm, page-flip menu).
- G0 taste board built and tested: `docs/website/references/_taste/index.html` (20 stills incl. 11 site screenshots taken with Playwright; local only).
- Screenshots noted: GTA VI site shows only a loader in headless Chrome (needs a longer/real-GPU capture); RasoiDesk hero seen for the first time (ivory page, Sora headline with an orange serif-italic word, cartoon mascot stirring a bowl, tile wall).

## 2026-12-05 | P0.3 done: five skills reviewed and installed
- A read-only Workflow (one reviewer per repo) found no malicious behaviour in any of the five repos (all SAFE_WITH_CAVEATS). Caveats handled in our copies: no pre-approved Bash for `watch` and always the local engine; sponsor promo and installer text removed from `rea-video`; Depth-Anything-V2-Large (non-commercial) warning and unpinned model/hyperframes warnings for `still-to-film`; unpinned `npx` and React-19-only R3F skill excluded for three.js; `with_server.py` shell/pipe caveats for `webapp-testing`. Full table: `research/third-party-skills.md`.
- Installed (project level, identical in `.claude/skills` and `.agents/skills`): 11 `threejs-*`, `watch`, `rea-video`, `shot-director`, `still-to-film`, `webapp-testing`. Not installed: pip packages (`rea-video` CLI, torch), `yt-dlp`, Deno, model weights.
- Prepared the 29.4 s `skills_reel_final.mp4` with the Frame Lab (882 frames, 20 likely cuts) for the style-pack study.
