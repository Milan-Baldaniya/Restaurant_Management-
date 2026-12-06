# N1-N4 Flow test: results (5 clips, read with Frame Lab + ffmpeg + OpenCV, 2026-12-06)

**Owner summary (Hinglish):**
1. Jeet N3 (Omni, Ingredients): chehra poora frame mein, camera locked, aur clip worried look par khatam hota hai; N2a (Omni cue) doosre number par.
2. Repeat karo: Omni 1.2 Ingredients + wahi cue-style prompt (change ko shabdon mein likho), 9:16, 720p kaafi; audio hamesha strip (`-an`), watermark ke liye neeche kam se kam 216 px crop (sparkle y 1704-1776 of 1920; 150 px kaafi nahi, corrected 2026-12-06).
3. Badlo: duration check karo (4 mein se 5 files sirf 3.9 s ki hain, pack mein 8 s tha), chehra thoda neeche rakho (hair top 10% margin ke andar na jaye), N1a/N1b ka model label dobara dekho (watermark alag hai).

`#n` = frame (1-based, Frame Lab), time = (n-1)/24 s. Frames, sheets and crops: `docs/website/references/_frames/n1-n4/<id>/` (git-ignored). N4 (the 1080p upscale) was not supplied. "Credits shown" is not in a file: owner column.

## Facts from the files (ffprobe)
| Take | Frames / length | Size | Video | Audio stream |
|---|---|---|---|---|
| N1a Veo cue | 190 = 7.917 s | 4.71 MB | 1080x1920, 24 fps, H.264 High, 4.52 Mb/s | AAC 48 kHz stereo, -47.6 LUFS, peak -33.1 dBFS |
| N1b Veo bare | **94 = 3.917 s** | 3.21 MB | same, 6.23 Mb/s | -37.5 LUFS, peak -17.7 |
| N2a Omni cue | **94 = 3.917 s** | 2.99 MB | same, 5.79 Mb/s | -37.2 LUFS, peak -22.5 |
| N2b Omni bare | **94 = 3.917 s** | 3.20 MB | same, 6.22 Mb/s | -37.5 LUFS, peak -27.0 |
| N3 Omni ingredients | **94 = 3.917 s** | 3.94 MB | same, 7.53 Mb/s | -35.2 LUFS, peak -11.0 (last 0.5 s louder, -24 dB) |

Four of five files are 3.9 s, not the 8 s the pack asked for (why: UNVERIFIED, owner to say what Flow showed). Every file has audio although the prompts said silent: stable low tones (100 Hz in N1b, N2a, N3; 440 Hz in N2b; 296 Hz in N1a; 416 Hz in N3), music or drone bed, not speech by spectrum (not heard by ear). Strip it with `-an`. No cut in any clip (Frame Lab `likelyCuts` = 0 for all five).

## Record table (first group by eye, second measured)
| Take | Credits shown | Watermark (measured, 1080x1920) | Eye and mouth, #1 | Eye and mouth, last frame | Face fully in frame at the end? | Teeth, text, speech | Readable at 360 px? | Outline (2 px = pocket line FWHM at 3 frames), fingers, boil |
|---|---|---|---|---|---|---|---|---|
| N1a Veo cue | owner | white "Veo" wordmark, bottom right, x 1025-1056, y 1882-1895 (32x14 px): 24 px from right (2.2%), 25 px from bottom (1.3%) | profile, eyes down-left, mouth closed, neutral | #190 (7.875 s): eyes up-left, closed-lip faint smile, calm | yes; glasses top at about y 148 (7.7%), inside the 10% top margin | no teeth, no text (card blank), speech not heard (drone only) | yes, but wrong story | outline not measured; hands in frame #31-#91 (1.25-3.75 s) on the onion, then flat on the card #127-#190; 5 digits plausible at #55 and #151, not checked on every frame; no boil seen in 9 face crops |
| N1b Veo bare | owner | **4-point sparkle**, bottom right, x 864-936, y 1704-1776 (72x72): 144 px from right (13.3%), 144 px from bottom (7.5%) | closed-lip soft smile, eyes down-left | #94: eyes down, lips closed, faint smile, brows level (pensive, not worried) | yes; hair top about y 240 (12.5%), clear | none seen, no hands visible, card blank | yes (change is small) | outline not measured; no fingers visible; no boil in 9 face crops |
| N2a Omni cue | owner | same sparkle, same box | closed-lip smile, looking left at window | #94: eyes down, brows lowered, lips pressed: reads worried | yes; glasses top about y 152 (7.9%), inside margin | lips parted a little at #48 (1.96 s), no teeth seen; no text; card scribble (see below) | yes (smile to worry reads) | outline 2 px (1 px at #1); no fingers; **extra scribble on the card #1-#19 (0-0.75 s), gone by #25 (1.0 s)**; smooth head lowering at #63-#70 (d spike 3.57 at #67), no warp |
| N2b Omni bare | owner | same sparkle | neutral, serious, looking left | #94: eyes closed or downcast, faint smile (content, not worried) | yes; hair top about y 144 (7.5%), inside margin | none seen | yes | outline 2 px at 3 frames; no fingers; no boil |
| N3 Omni ingredients | owner | same sparkle | calm, eyes down, mouth closed | #94 (3.875 s): inner brows raised, brows drawn, lips pressed and down: clearly worried | yes; hair top about y 190 (9.9%), at the margin line | lips closed at #60 and #72, no teeth, no text, card blank | **yes, best** (worry visible in the 360 px montage) | outline 2 px at 3 frames, gap in the pocket top line at #1 only; no fingers (arms hang, hands behind counter); smooth head lowering at #74-#78 (d spike 3.15), no boil seen |
| N4 upscale | not supplied | | | | | | | |

## Measured per take (answers 2, 5, 6, 7)
| Take | Frame 0 vs A21 / last vs A22 | Camera (SIFT scale from #1, 480 px frames) | Still at start / end (frame-diff vs first / last, thresholds 2.5-4.0) | Size at 720p crf 26 (g12 for scrubbing) / 540p |
|---|---|---|---|---|
| N1a | not A21 (different shot: profile, diagonal counter); ends smiling, not A22 | not locked: lateral drift of -121 px (25% of width) and x1.059 by #190, only 23 of 93 matches (partial) | head 0.08-0.25 s both ends | 0.94 MB (1.64 MB) / 0.63 MB, 7.9 s |
| N1b | not A21 (wider, smiling); last is not A22 | locked: x0.999-1.003, shift at most 1.5 px | head 0.25-0.33 s at start, 0.25-0.71 s at end; whole frame 0.6-1.5 s / 1.6-2.0 s (only the head moves) | 0.49 MB (0.98 MB) / 0.27 MB |
| N2a | not A21 (smiling, scribble); last closest to A22 by eye | **push-in x1.075 at #94 about the frame centre (about 7.5%, matches the 8% cue)** | none (at most 0.3 s) | 0.54 MB (0.95 MB) / 0.35 MB |
| N2b | not A21; last is eyes-closed smile, not A22 | locked: x1.000-1.001 | head 0.6-1.0 s at start, 0.3-0.4 s at end | 0.47 MB (0.99 MB) / 0.29 MB |
| N3 | #1 is calm and eyes down like A21 but wider framing; last worried, not the A22 pinch | locked: x1.000 (the 8% push-in in the prompt was not done) | none at pixel level (0.1-0.3 s); the expression itself is steady from #72 to #94 (2.96-3.88 s) by eye | 0.58 MB (1.10 MB) / 0.36 MB |

- A21 vs A22 SSIM is 0.950 (control). First frame vs A21 is 0.32-0.40 raw, 0.25-0.54 aligned; last frame vs A22 is 0.33-0.40 raw, 0.13-0.53 aligned. **No take starts on A21 or ends on A22 in the SSIM sense** (identity, room, props kept; framing, pose and mouth redrawn, as in the earlier calibration clip).
- None of the clips holds a still for 1 s at both ends. Holds must be made in the edit (freeze frame): consistent with film-script section 3.
- Not a loop (first and last frames differ); scroll-back as reverse play works. 94 frames as WebP q75 at 540x960 is 5.3 MB (N3), 4.5 MB (N2a), 2.7 MB at 12 fps (N3): the H.264 above is 9x smaller. For seek-scrubbing use the g12 file or extract frames at 12 fps.
- Watermark: only N1a has the "Veo" wordmark (same 24 px spot as the calibration clip). N1b, N2a, N2b, N3 carry the same semi-transparent sparkle at the same box, constant in all first/last frames checked and in the 0.5 s contact sheets. It sits on the counter, far from the face. Bottom edge 144 px (7.5%) is inside the 10% bottom margin (192 px), the right edge 144 px (13.3%) is outside the 10% side margin (108 px): remove it by cropping at least 150 px off the bottom and re-fitting to 9:16 (about x1.09). Never inpaint. That N1b (labelled Veo) shows the sparkle and N1a (Veo cue) the wordmark suggests the two were not made the same way: UNVERIFIED, owner to check the model label and credits of both.

## Comparisons
- **Cue vs bare, Omni (N2a vs N2b):** the cue won. N2a ends worried and has the 7.5% push-in; N2b ends eyes closed with a faint smile and no push. Cost of the cue: the scribble that pops off the card at 0.75-1.0 s. **Cue vs bare, Veo (N1a vs N1b):** not comparable (N1a is a different, 8 s, wordmark take where the man orbits and touches the onion; N1b is a locked pensive smile). Neither Veo take reached "worried".
- **Veo vs Omni on the same frames:** Omni (N2a) got the expression direction right and the push-in; Veo did not. Both ignored A21/A22 as exact ends. One take each, so this is a hint, not proof.
- **Frames vs Ingredients (N3 vs N2a):** Ingredients gave the clearest, most readable worry, a wider whole-face frame, no pop-in prop, no hands, but no push-in. Frames mode did not pin the ends anyway, so its only advantage was not seen.

## Recommendation
- **Best for the site: N3.** It passes the pack's reading order: face in frame at the end; no fingers, teeth, text or speech; the change is visible at 360 px; outline steady at 2 px; the mark is on the counter and off the face. Runner-up N2a (needs the card scribble trimmed: start the scrub at 1.0 s, #25).
- **Repeat for T-2, H-1, Serve:** Omni 1.2, Ingredients, 9:16, reference triple for the face plus the set plate plus the objects, one explicit change in plain words, "No dialogue, no music" (it does not remove the audio bed, so always `-an`), 2-3 takes per clip. For T-2 and Serve the hands are the risk (N3 had none): keep them hidden or flat, check every digit.
- **Change:** put the face lower so hair and glasses stay below y 192 (N2a, N2b, N1a break the 10% top margin); keep the bottom-right 150 px free of objects; ask for the 8 s length and say so (the files are 3.9 s, cause UNVERIFIED); add the push-in in code (CSS or canvas scale 1.0 to 1.08) because N3 did not do it; build holds by freezing #1 and the last frame.
- **1080p is not needed.** The site shows about 480-560 CSS px wide: 720x1280 H.264 crf 26 (0.5-0.6 MB for 3.9 s) is 0.64-0.75x device pixels at DPR 2, acceptable with this grain; 540p (0.27-0.36 MB) for slow networks. The 1080p files carry detail up to near Nyquist (not a blurry stretch), so the generator or upscaler added detail; native resolution UNVERIFIED. Do not pay for the upscale or a bigger model for the site.

## Verification
- **Measured (numbers from the files):** all ffprobe facts; loudness, pitch and spectrum (ffmpeg, FFT); watermark boxes (local-contrast threshold, then viewed at 4-6x); camera scale and shift (SIFT + RANSAC on all frames at 12-frame steps); head and whole-frame hold times; SSIM against A21 and A22 (own Gaussian SSIM, 360x640 grey); pocket-line FWHM at three frames (N3, N2b, N2a); spectral share near Nyquist; encode sizes (libx264 preset slow, libwebp q75).
- **Looked at (images, with frame numbers):** the 0.5 s contact sheets of all five; first/last frames next to A21 and A22; nine-frame face crops of each clip (#1 to #94 or #190); N1a hand crops (#31-#190); N2a card crops (#1-#31); mouth crops (N2a #48, N3 #60, #72); dense frames #63-#70 (N2a) and #72-#79 (N3); the 360 px montage; head-top crops at the last frame. About 9 of every 94 frames per clip were viewed, not all.
- **Could not check:** credits shown, the model and duration settings actually used, native generation resolution, sound by ear (speech excluded by spectrum only), ink boil beyond the sampled frames and outline thickness for N1a/N1b, identity drift against A01/A04 (looks like the same man by eye, not measured), finger count at every frame of N1a, N4, and any browser scrub test (decode, iOS, memory). Head-top margins are read by eye from crops (about +-10 px). One take per setting: every comparison above is a hint.
