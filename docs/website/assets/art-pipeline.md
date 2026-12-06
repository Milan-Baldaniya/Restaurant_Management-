# Art pipeline: from the owner's pictures and clips to the site (B-assets)

2026-12-05 · scripts `scripts/art/` (`process-stills.mjs`, `process-clips.mjs`, shared `lib.mjs`, pixel maths `analyse.mjs`), components `src/site/art/` (`Plate.tsx`, `Clip.tsx`, `StandIn.tsx`, `manifest.ts`) · reads the production names of [`prompt-pack-n0.md`](prompt-pack-n0.md) and [`../design/film-script.md`](../design/film-script.md) (A01-A46) · supersedes the six `n0-lite.md` names.

**What it does.** The owner drops generated stills (and later Flow clips) into one folder OUTSIDE the repo. One command per kind makes web-ready, checked copies in `public/site/art/`, writes `manifest.json` (the file the site reads) and adds one row per file to the licence register. The raw files are only ever read and are never committed; our own processed art is small and IS committed.

## Run it (three commands)

Source folder: `C:\Users\MILAN\Downloads\flow test\n0\` (set `ART_SRC` or pass `--src` to change it). Run from the repo root, in any shell:

```
node scripts/art/process-stills.mjs --expect A01,A02,A03,A04,A05,A06,A07,A08,A09,A10,A11,A12,A13,A14,A15,A16,A17,A18,A19,A20,A20b,A21,A22
node scripts/art/process-clips.mjs --frames 12
node scripts/art/process-stills.mjs --report
```

`npm run art:stills` and `npm run art:clips` are shortcuts for the first two. In PowerShell a bare `--` is swallowed before npm sees it, so flags after them fail there (`npm run art:stills -- --only A11` reads `--only` as an npm option); quote it (`npm run art:stills '--' --only A11`) or call `node` directly as above. Comma lists work quoted or not, even though PowerShell splits an unquoted one into separate words.

1. **Stills.** Processes every `A##_name.png` it finds (also `.jpg`, `.jpeg`, `.webp`; a letter after the number is fine: `A20b_table7_forearm_down.png`). A partial batch is normal: files that are not there yet are simply not processed. `--expect` is optional (default: expect nothing) and only adds a line "EXPECTED BUT MISSING" for ids you name (a whole id like `a11_plate_empty`, or just the number `A11`). Files whose bytes did not change since the last run are skipped (`--force` redoes them). About 1.5 s per picture.
2. **Clips.** Processes every `A##_name.mp4` (`A44_clip_t2.mp4`). About 11 s for an 8-s clip with `--frames 12` on this PC. Leave `--frames 12` out and the frame sequence is not made.
3. **Report.** Prints every slot in the manifest with sizes, the two check results and any warnings, and says which expected ids are still stand-ins. It also lists files the manifest names that are missing on disk.

Then check `scratch-art/checks/`, and commit `public/site/art` and `docs/website/assets/licence-register.md` (the scripts never commit and never push).

Useful flags: `--only A11,A13` (just these), `--widths 480,768,1080`, `--grade warm`, `--grain 0.035` (see "Grade and grain"), `--webp-quality 92 --avif-quality 75` (defaults 82 and 55; [the texture research](../research/texture-material-light-2026-12.md) found a card's paper fibre mostly gone at WebP q80 and AVIF q60, so try `--only A12,A13` with these if a 200% crop of a macro card looks smooth; the files get about twice as big), `--tool veo|omni|chatgpt|"text"` (the register's tool column; stills default to ChatGPT image, clips to Flow Veo 3.1 Lite), `--out <folder>` and `--register <file>` (for a trial run: the register then defaults to a file inside `--out`, so a test never edits the docs), `--no-preview`, `--help`. Exit codes: 0 done (warnings are not errors), 1 something failed, a clip was refused, or there was nothing to do, 2 a bad flag or a missing folder.

## What it writes

| Output | What it is |
|---|---|
| `public/site/art/<slot>-480.webp`, `-768`, `-1080` and the same `.avif` | The picture at three widths, never wider than the source (a 1024 px source gets 480, 768 and 1024, and the report says so), the source's aspect ratio kept, nothing trimmed or cropped. WebP quality 82 effort 5; AVIF quality 55. |
| `manifest.json` > `slots.<slot>` | Slot id, asset id (`A11`), files with sizes, a 24 px blurred WebP as a base64 data URI (`lqip`), mean colour, check C7 and C5 numbers, the warnings, grade and grain used, the source file name, its sha1, bytes and size, the date. Keys are sorted so a re-run does not shuffle the diff. |
| `public/site/art/clips/<slot>/<slot>.mp4`, `.webm`, `poster.webp`, `f0001.webp ...` | The clip, its poster (the first frame of what was encoded) and, with `--frames`, the frame sequence. `manifest.json` > `clips.<slot>` holds sizes, trim, crop, poster LQIP, frame count and the same provenance fields. |
| `docs/website/assets/licence-register.md` | One row per ingested file (see "The register"). |
| `scratch-art/checks/<slot>.png`, `<clip>-crop.png` | Pictures of what the checks saw, for you to look at. Git-ignored. |

The slot id is the file stem in lower case: `A11_plate_empty.png` becomes `a11_plate_empty` (letters, digits, `_`, `-` only; a name with spaces or brackets is skipped with a message, and a second file for the same slot is skipped in favour of PNG over WebP over JPEG). Anything not named `A##_name` is listed as "Ignored" so a typo shows up.

## The checklist every picture must pass

The pack's checks C1-C9 (`prompt-pack-n0.md`, section "The checks") stay the owner's and mine. The scripts do two of them and some file hygiene; the rest are by eye.

| Code | Check | Who |
|---|---|---|
| C1, C2 | 8-px blur separation; readable at 360x640 | by eye |
| C3 | exactly five digits on every visible hand | by eye, 200% zoom |
| C4 | no letters, digits, logos or QR shapes anywhere | by eye, 200% zoom |
| **C5** | the face and the key object stay inside the margin | **script, partly**: detail crossing the outer 6% of any side is reported with where (`--margin 0.10` asks for the pack's 10%); it cannot tell a head from a chair, and "hair top 7% below the top edge" is by eye |
| C6 | head size 22-29% of the frame height | by eye (measure) |
| **C7** | bottom-right corner empty | **script**: the bottom-right 12% x 12% (`--corner 0.15x0.10` is the pack's "15% across and 10% up") |
| C8, C9 | forbidden things; same man as A01 | by eye |
| file | PNG, the biggest one (not a screenshot), vertical, one file per slot, a name like `A07_owner_state_weighing.png` | script reports names, size and ratio |
| size | 9:16 ideal. A 2:3 picture is accepted with a warning (the pack: the story sits in the middle 80%); it is never cropped here. At least 1080 px wide; narrower is processed, not upscaled | script warns |

## Reading the warnings

Warnings never stop a run: they are the list of things to look at, with the preview image next to them in `scratch-art/checks/` (the edge band tinted blue, flagged stretches red, the C7 corner boxed in green, amber or red).

- **`C7 ... is NOT empty` (warn).** The corner differs from what surrounds it: a watermark, logo, text or an object. The line gives mean luma, variance (the raw numbers), detail (standard deviation of luma once a flat slope is removed, so a smooth gradient does not count) and crisp marks (percent of pixels that stand clearly out of the corner's own slope). Fix by an edit in the image tool, never by painting over a mark.
- **`C7 ... has texture` (check).** There is texture but it looks like its surroundings (wood grain, bokeh): the pack passes plain wood. Look at the preview: an object that happens to continue the pattern would still be a fail.
- **`C5 detail touches the outer 6% on: top (31-62% along it), ...`.** Something crisp crosses that band, and the numbers say where along the side (percent of its length). A counter or table running out of frame at the bottom is expected on counter shots; a head, hand or the key object near an edge is not. Hair or a hand on the top or a side is the thing to catch.
- **`aspect 0.6667 (1024x1536)`.** Not 9:16. Nothing was cropped; on the page `object-fit: cover` crops the sides.
- **`source is 900 px wide (narrower than 1080)`.** The largest file is 900 px. A phone at 3x pixel density shows a 360 px column at 1080, so below that it is slightly soft, never upscaled.
- **`REFUSED ... landscape` (clips).** See "Clips".

How the checks decide (thresholds are named constants at the top of `analyse.mjs`; they were set on the owner's own older Flow stills and clip frames, seven real pictures, so recheck them on the first real N0 batch): a plain wall measures detail 0.004; a lit wooden table 0.05-0.13; a flat or gradient corner with grain 0.012. C7 is ok below detail 0.025, check from there, warn from 0.05 or when 1% of the pixels are crisp marks, unless the two neighbouring tiles of the same size (left and above) have similar detail (within 1.5x + 0.01), similar brightness (within 0.08) and a similar share of crisp marks: then it stays at check. C5 counts a pixel as detail when its Sobel gradient is above 0.03 on a 540 px copy blurred with a 5-tap kernel, and only in 12 px blocks busier than the picture's typical block (twice the median share and at least 5 points more), so a picture that is textured everywhere (a table filling the frame) flags nothing; a side touches when at least 0.15% of its band qualifies.

## Grade and grain

Both are off by default and baked into the pixels only when asked. The page adds its own look, so the files stay plain unless there is a reason.

- **`--grade warm`.** Exactly two operations, nothing else (no white balance, no tint; the name is the look it is meant for, the warm set, not a warming filter): (1) a slight S-curve on luma, 20% of the way to a smoothstep, colour kept by scaling red, green and blue together: 64 becomes 59 and 191 becomes 196 (about 2 points of full scale each way), 0, 128 and 255 do not move; (2) saturation up by 2% in the deepest shadows, fading to nothing at mid-grey, around the new luma. Alpha is untouched. On a dark flat test picture the mean luma went from 43.1 to 38.7.
- **`--grain 0.035`.** ONE monochrome grain layer: the same random value added to red, green and blue of each pixel, one value per pixel at each file's own resolution, seeded by slot and width so a re-run gives identical bytes. The number is the standard deviation as a share of full scale at mid-grey, weighted down to 35% at pure black and pure white; 0.035 is about 9 levels of 255. Measured on a flat test picture: WebP q82 keeps all of it (6.0 of 6.0 levels), AVIF q55 about 78% (4.7), and it costs bytes (a flat 1080x1920 picture went from 4 KB to 328 KB as WebP and 140 KB as AVIF). On real stills the encoders delete far more of a fine grain: [the texture research](../research/texture-material-light-2026-12.md) measured WebP q80 keeping 62-74% of a 2.9-level grain and AVIF q60 only about 16%.
- **The double-grain risk, and why the default is 0.** The model's stills carry almost no grain (flat-area SD about 0.5 of 255 in the owner's stills; asking for "one fine film grain" in the prompt did not make any), and the site lays ONE grain tile over the finished stage (`public/site/grain.png`, a 192 px tile at alpha 10/255, made by `scripts/art/make-grain.mjs`; the research's rule is "bake none"). A baked layer on top is a second grain of a different scale: it scales with the picture and each encoder keeps a different share of it, while the tile is drawn at device-pixel size. The result reads as dirt and differs by browser (AVIF or WebP). Use `--grain` only for a surface the CSS tile does not cover.

## Clips

`A44_clip_t2.mp4` and friends (`A45`, `A46`). Per clip, in this order:

1. **ffprobe, then refuse a wrong shape.** A landscape clip (16:9) is REFUSED with a message: a centre crop to 9:16 keeps about 32% of the width and cuts the story (in the calibration clip the whole head fell outside the window, `../references/flow-calibration-result.md`). Make it native 9:16 in Flow. A clip within 3% of 9:16 is accepted quietly, a slightly wider one (up to 12%) with a warning, anything wider is refused; a taller one is accepted with a warning (the extra height is cut from the bottom).
2. **Trim** with `--start` and `--end` in seconds (default: the whole clip; they apply to every clip of the run, so use `--only` to trim one).
3. **Crop the mark off, never hide it.** `--overscan 0.08` is an 8% zoom: the kept window is 1/1.08 of the frame, exactly 9:16 with even sides, so 7.4% of each side's length is cut in total. `--anchor top` (default) keeps the top and the horizontal middle: the whole cut falls on the bottom edge and half of the sideways cut on each side. `tl` cuts bottom and right, `center` is a plain centred zoom (it clears the least). Nothing is inpainted, blurred or covered, so the provenance marks stay. A window larger than 720x1280 is scaled down (never up), so a 720x1280 clip becomes 666x1184 and a 1080x1920 clip 720x1280.
   The mark in the calibration clip is the white "Veo" wordmark, about 32x15 px, 24 px from the right and bottom edge of a 1920x1080 frame (`../references/flow-calibration-clip.md`): a 56x39 px box with its margins. Its size in a native 9:16 render is UNVERIFIED, so `--mark-box 160x80` (about three times that) is the box the crop must clear: with the default settings a 720x1280 clip loses 96 px at the bottom and a 1080x1920 clip 160 px, so it is cleared; if it is not, the run prints the overscan that would clear it. `scratch-art/checks/<clip>-crop.png` shows the source frame with the kept window (green) and the box (red).
4. **Strip the audio** (the Flow bed is music-like and ignores "no music"; the files have no audio track at all) and all metadata. **Encode** H.264 (High, level 4.0, CRF 24, preset slow, yuv420p, a key frame every 48 frames, `+faststart`) and WebM VP9 (CRF 34, row-mt, cpu-used 2). The source's colour tags (smpte170m matrix, bt709 primaries, sRGB transfer in the calibration clip) are kept, not rewritten, so the colours stay what the owner saw. Outputs are deterministic (on the same machine the same input and options give the same bytes, so a re-run never makes a diff for nothing) and are checked after writing: size, one stream only, the index at the front.
5. **Poster** (WebP q82, first frame of the encoded clip) with a 24 px LQIP; **`--frames 12`** writes WebP frames at 12 fps (540 px wide, quality 78) as `f0001.webp ...`. The source clips have ONE I-frame, so a `<video>` cannot be scrubbed back and forth without stalling; frames can.

Measured on 8 s of the owner's real footage cut to 9:16 for the test: mp4 688 KB, webm 457 KB, poster 26 KB, 95 frames 1.49 MB (about 16 KB each), 11 s for everything. The crop only removes pixels, it never paints any. SynthID lives in the pixels and is designed to survive a crop and a re-encode (not verified here); any C2PA data in the source file does not travel into the re-encode (all metadata is stripped), so the on-page credit line ("Kuch visuals AI se bane hain...") and the register are the disclosure. The raw masters stay untouched in the owner's folder.

## Using it in code

```tsx
import { Plate } from '@/site/art/Plate';
import { Clip } from '@/site/art/Clip';
import { getClip, hasSlot } from '@/site/art/manifest';

<Plate slot="a11_plate_empty" alt="Khaali counter" priority sizes="(min-width: 768px) 40vw, 100vw" className={...} style={...} />
{hasSlot('a13_tent_glow') ? <Plate slot="a13_tent_glow" alt="" /> : <TheFallbackLayout />}
<Clip clip={getClip('a44_clip_t2')} name="a44_clip_t2" alt="..." />
```

- **`<Plate>`** is a SERVER component: a `<picture>` with AVIF then WebP `srcset`s, `sizes` (default `100vw`), the LQIP as the blurred background while it loads, `width`/`height` and a matching `aspect-ratio` (no layout shift), `loading="lazy"` unless `priority` (then eager and `fetchpriority="high"`). `style` is merged over its own aspect-ratio and background. A picture with transparency (a cut-out object) keeps it: no LQIP and no flat fill behind it. The frame has no radius or shadow: D4.25 (full-bleed on phones, radius 26 from 768) is the section's `className`.
- **`hasSlot(id)`** is true only when the manifest has a usable entry (a valid file list) for the slot: false for a missing, empty or damaged manifest, for a slot never ingested and for a damaged entry. It reads the manifest only; it does not look for the image files on disk (a Vercel function does not have `public/`), and `--report` is what lists missing files. `hasClip(name)` is the same for clips.
- **A slot with no file renders a stand-in:** a flat block in the site tokens (`--line` fill; no icon, gradient or text) of the real shape (9:16 unless `standInAspect`). In development and when the Plate has `lab` (the hidden `/lab/*` pages) it carries a small caption `slot a11_plate_empty`; in production it is the bare block with no caption and no text. Every stand-in has a `data-art-standin="<id>"` attribute: after `next build`, searching the built HTML for it finds every placeholder that would ship (D-A06: none at launch).
- **`<Clip>`** is a client component. Its `clip` prop comes from `getClip(name)` on the server (plain data). It renders a `muted` `playsinline` `<video preload="none">` with the poster, WebM first (`prefer="mp4"` flips it). Rules: it plays when at least half of what can be seen of it is on screen (a 9:16 clip taller than a laptop's viewport counts against what is possible), ONE clip at a time (the most visible takes the decoder, the other goes back to its poster, a 10-point margin stops flapping), nothing plays in a hidden tab, a data saver or 2G connection does not pre-load, and it never has sound or controls. Under `prefers-reduced-motion` and `<html data-motion="static">` (Halka mode) nothing plays and only the poster is fetched; changing either while a clip plays puts it back on its poster. A clip longer than 5 s (or looping) gets a visible 44 px pause button at the top right (WCAG 2.2.2; the labels "Video roko" and "Video chalao" are NEW strings that need the owner's nod); once he pauses, it stays paused until he presses play.
- **`manifest.ts` is server only** (it reads `public/site/art/manifest.json` with `node:fs`). `loadManifest()` never throws: a missing, unreadable or malformed file gives an empty manifest, so the site builds before any art exists, and one bad entry is dropped on its own. In development it re-reads on every call, so a fresh ingest shows without a restart.

## The register

`docs/website/assets/licence-register.md` is created with a header on the first ingest. The scripts only add rows to its section "Ingest log (written by scripts/art)", after the last table row, so the hand-filled table of `prompt-pack-n0.md` section (e) (tool as shown, plan, prompt id, seed, visible mark) can sit above it in the same file. Columns: slot, source file, sha1 of the source exactly as ingested, tool, date, rights note "owner-generated, Google/OpenAI terms, AI-labelled on site". A slot + file + sha1 already there is not added twice; a replaced file adds a new row (the ledger is append-only). A file's sha1 also decides what is skipped on the next run.

## If something goes wrong

- "Source folder not found" / "Nothing to do": the folder or the names. Names must start `A`, two digits, an optional letter, `_`.
- "ffmpeg and ffprobe were not found": `winget install Gyan.FFmpeg`, open a NEW terminal, or set `FFMPEG_PATH` and `FFPROBE_PATH`. The script also looks in `%LOCALAPPDATA%\Microsoft\WinGet\Links`.
- "Could not load sharp": run `npm install`. sharp is Next's optional dependency (0.35.6 in the lock file), not listed in `package.json`.
- A rename fails (`EPERM`) while `npm run dev` is running: stop the dev server for the run, or run again.
- `MARK BOX NOT CLEARED`: raise `--overscan` to the number the line suggests, then look at the crop check image and the poster's bottom-right corner.

## UNVERIFIED and limits

- The checks were calibrated on seven real pictures (the older 16:9 stills and clip frames, which are busier than the vertical N0 shots will be) and on synthetic ones; expect to retune `analyse.mjs` after the first real batch. They cannot see a face, a finger count or a likeness.
- Where the Veo mark lands in a native 9:16 clip (pack section (d), question 6). Until a take exists the `--mark-box` is a guess.
- `Clip`'s playback rules were verified by server-rendering it, by a pure test of the one-decoder rule (`pickClip`) and by a test of the whole registry with a mocked IntersectionObserver and document (starts at half visible, switches with the 10-point margin, a clip taller than the viewport, pause in a hidden tab, release, take-over when the owner unmounts, the visitor's pause and play, pre-fetch), not in a browser: the real observers, `play()`, the pause button and the reduced-motion switch need a phone check at G2 (S24 and a low-end Android). Neither those tests nor `next build` were run in the repo's suite: they were throwaway scripts outside it. VP9 on a low-end Android's decoder is also unmeasured: if it janks, flip to `prefer="mp4"` (hardware H.264 everywhere).
- AVIF is encoded at quality 55, effort 4 with sharp's default 4:4:4 chroma; a lighter 4:2:0 would be smaller. File weight is a Q-pass question (D-07).

## Printing our own marks on an object (D-36)
`node scripts/art/bake-prints.mjs` prints the QR pattern, the Restonu logo and "SCAN KARO" on the tent card (a12, a13) and the logo and menu bars on the phone screen (a18) with a perspective warp and a multiply (card) or normal (screen) blend. It starts from `scratch-art/source-original/` (untouched copies, git-ignored), writes the printed PNGs to `scratch-art/source/` under the same names and a debug picture to `scratch-art/checks/`; then run `node scripts/art/process-stills.mjs --src scratch-art/source` (it only re-processes changed files). The corners and colours are constants at the top of the script. The drawing code (QR pattern, logo and text coverage, the homography warp, the multiply and normal composites) lives in `scripts/art/lib-print.mjs`, which the clip printer below uses too; moving it there did not change a byte of the printed stills (checked by sha1 after a `--force` run).

### Prints in the clips (A44, A46)
The two clips that show the tent card (A44: the owner carries it to the round table; A46: the waiter serves the thali beside it, with the phone lying on the table) come from Flow with blank cards, so the same printed card is put on them with code, in every frame: `node scripts/art/bake-video-prints.mjs` (then `process-clips.mjs` as usual). It starts from the unprinted clips in `scratch-art/clips-src-original/` (kept on the first run, git-ignored), decodes them to RGB through ffmpeg, prints, and writes `scratch-art/clips-src/<same name>` as H.264 crf 10 preset slow, 24 fps, with the source's colour tags and the ORIGINAL audio stream copied bit for bit (the md5 of the audio is identical). The corners are in `scripts/art/video-print-quads.json`.
- **A46 (camera locked, card and phone do not move):** one measured quad for the card's front face and one for the phone's screen (a rounded rectangle fitted to the saffron area; the phone lies on its side, so the logo is printed as a landscape phone, 19.5 : 9). The tray, the thali, the waiter's hand and the steam pass in front of the card in frames 20-53: per frame, whatever differs from the clean card (a mix of the first and last frame plus a smooth drift correction) or has an edge the clean card does not have is the occluder, grown 3 px and feathered, and the print weight there is 0. The five pale blocks the model drew on the phone screen (no letters) are painted out of every frame first (a cubic surface fitted to the rest of the screen), then our logo and bars go on in light ink as on the still; where the steam wisp crosses the screen (frames 36-50) the print weight drops.
- **A44 (the card moves):** the quad of the card's cream face is tracked in all 94 frames (`scripts/art/track-a44-card.py`: colour segmentation of the face, minus skin-coloured pixels, a clipped least-squares line per side, then a robust LOESS smoothing over time; it needs Python with OpenCV and numpy and writes the quads into the JSON, so the bake itself needs neither). The AI card is not rigid: its face is 186 x 157 px at the start and 180 x 193 px from frame 62, so the print is not glued to the quad; it keeps its own proportions (the stack is 80% of min(width, height) and rides at 55% of the face's height). The owner's thumb and fingers sit on the card's top edge in nearly every frame: skin-coloured pixels (HSV saturation >= 108, grown 3 px, feathered) get print weight 0. The face never turns edge-on in this clip (smallest width / height 0.90); the print would fade out under 0.5 if it did.
- **Limits:** the processed A44 crop (`--anchor top`, 0.1268) cuts the right side of the frame at x = 1016, so the card, which runs to the right edge in frames 42-62, loses up to the right third of its face there (print included). The print is a flat decal: it has no paper grain and no motion blur of its own (the AI card is sharp in its fast frames, 22 px per frame at most).
