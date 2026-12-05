# Workflow scripts: how the research pages were made

Each `.js` file here is a Claude Code **Workflow** script (several agents in a pipeline: analyst, then challenger, then fixer; or researchers, then a verifier). They are kept so that (a) a page lost in a session reset can be regenerated and (b) the method can be audited: every page was checked by a second agent that re-opened the real frames or sources, and the fixer applied the corrections (the pages end with a "Verification" section that says how many claims were confirmed, corrected or unclear).

**Rerun:** only when the owner has opted in to multi-agent work (he said "use a workflow", or "ultracode" is on). Call the Workflow tool with `scriptPath` set to the absolute path of the file here. The scripts hard-code `REPO = 'C:\\Users\\MILAN\\Downloads\\restaurant_management'`; change it if the repo moves. The script's own prompt names the pages it writes; the agents must be told nothing else.

| Script | Writes | Needs locally (git-ignored, recreate with the Frame Lab) |
|---|---|---|
| `r2-frame-analysis.js` | `references/pin-a-rosso.md`, `pin-b-menu-3d.md`, `pin-c-wake-the-beans.md`, `skills-reel.md` | `references/_frames/<id>/` from `framelab.mjs prepare <id> <mp4>`: the three Pinterest MP4 URLs are in `PLAN.md` Appendix D; the reel is `skills_reel_final.mp4` in the ink-story pack of the style packs folder |
| `r2-dribbble-diorama.js` | `references/dribbble-restaurant-3d.md` | `_frames/dribbble-restaurant-3d` from the owner's MP4 (4.7 s, 1600x1200, 30 fps) |
| `r4-loved-sites-live.js` | `references/limeduo-brothmere-scrub.md`, `airpods-pro-desktop.md`, `savor-desktop.md`, `masque-desktop.md`, `rasoidesk-interactions.md` | live captures made with `scripts/framelab/livecapture.mjs`; the settings used are in each page's "Facts" section and in `_frames/<id>/meta.json`; the RasoiDesk hover/click run used a small interaction module kept outside git |
| `r5-free-tools-components-picturethis.js` | `research/free-ai-media-tools-2026-12.md`, `component-libraries-2026-12.md`, `picture-this-review.md` | internet; the Picture This bundle quarantined at `D:\dev\tools\skills-src\picture-this` (read-only review, nothing is run) |
| `v1-style-pack-study.js` | `references/style-<pack>.md` (8), `research/directors-bible.md`, the "V1 verdict" block in `references/style-pack.md` | the style packs folder (`D:\dev\3D-Styles-Pack`) and the installed `shot-director` skill |
| `review-five-skills.js` | the security review summarised in `research/third-party-skills.md` | the five skill repos cloned under `D:\dev\tools\skills-src` |
| `review-jelly-lab.js` | no file: returns findings + skeptic verdicts; the lessons are in `design/interaction-lessons.md` | the lab code under `src/app/(site)/lab/jelly/` and `src/site/motion/` |
| `d3-concepts.js` | `strategy/concept-<n>-<slug>.md` (six concept docs); returns four judges' scores | every page named in its READ list (taste rules, copy spine, directors bible, the verified reference pages) |
| `flow-calibration-analysis.js` | `references/flow-calibration-clip.md`, `flow-calibration-stills.md` | the owner's Flow files (`C:\Users\MILAN\Downloads\flow test\`: a, a2, b, b2, c .png and `video.mp4`) and `_frames/flow-calibration/` from `framelab.mjs prepare` |
| `fonts-research.js` | `research/fonts-2026-12.md` | internet (font foundries, Google Fonts, Indian type coverage) |
| `film-emotion-research.js` | `research/film-direction-v2-emotion.md` (R6, D-A16: emotion craft, AI-video emotion rules, ink look, owner truths, cast sheet, arc over the six sections) | internet, the approved copy block in `design/copy-spine.md`, the owner's Flow files |
| `review-b-leads.js` | no file: returns confirmed findings, refuted claims and low notes for the call-back CTA + leads feature (security/abuse, SQL + route, site UI, portal UI + i18n + tests + docs); every medium/high finding re-checked by a skeptic | the code named in `design/cta-leads.md` |

**If a rerun disagrees with an existing page,** keep the page that has a Verification section, note the difference in `02-progress-log.md`, and re-check the contested claim against the frames yourself (never from a thumbnail).
