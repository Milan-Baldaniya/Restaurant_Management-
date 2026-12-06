import { Plate } from '@/site/art/Plate';
import { ControlledClip } from '@/site/art/ControlledClip';
import { getClip } from '@/site/art/manifest';
import { hasSlot } from '@/site/art/manifest';
import { ART_KEYS, ART_SIZES, ART_SLOTS, type ArtMap } from './data';
import { StoryStage } from './StoryStage';
import styles from './story.module.css';

// =====================================================================================================================================================
// <Story />: S2 Problems, S3 Solution and S4 How it works as ONE scroll-driven "Counter saaf" stage (docs/website/design/storyboard-counter-saaf.md,
// design-system-site.md D4, film-script.md units U2 to U5). Put it between the hero and S5 in `<main>`, inside <SiteShell>:
//
//     import Story from '@/site/story/Story';
//     <main id="main"> <Hero /> <Story /> <Plans /> <Cta /> </main>        (no props)
//
// A SERVER component: <Plate> and the art manifest read files on the server, so the pictures are rendered here and handed to the client stage as props.
// A role whose slot has no file in the manifest gets no picture: the stage draws that part itself (flat shapes in the site's neutrals, the spike's look),
// so the page works before the owner's art exists and each plate takes over by itself as it is ingested.
//
// WHAT IT IS (src/site/story/*)
//   timeline.ts      the pure function of scroll progress p: every beat, the sentinel ranges, the track length (TRACK_SVH, PACE).
//   data.ts          the slot ids, the regions of the counter plate, the words (all from COPY, plus ONE NEW caption), the cut-ins.
//   LiveStage.tsx    the pinned stage: a tall track, one sticky 100svh stage, flags written straight to the elements, haptics, the two jelly moments.
//   StaticStory.tsx  the static tier (Halka mode, prefers-reduced-motion): the full counter, the counter after the turn, one frame per chapter, the end.
//   StoryStage.tsx   reads <html data-motion> and picks one of the two. The server markup is the live stage in its plain flowing form (no script: every
//                    approved line, the full counter and the tally are on the page, nothing hidden).
//
// TRACK LENGTH. TRACK_SVH = 6.48 screens (5.48 of pinned scroll): S1 (1.0) + this + S5/S6 (1.0) = 8.48, inside the story-act target of D4 6.5 item 7 (8.5,
// hard fail 9.0). `PACE` in timeline.ts stretches every beat at once (1.25 gives about 8 screens: the brief's "about 8" is PACE 1.25, the doc's budget is
// PACE 1). The page above the track must not clip overflow with `overflow: hidden` or `auto` (that kills `position: sticky`); use `overflow-x: clip` as
// SiteShell's page does.
//
// SLOT IDS (public/site/art/manifest.json; the lower-cased file stems of the owner's N0 pictures)
//   a11_plate_empty           the empty counter plate: the base of every plate view.
//   a14_plate_card_onion      two patches, cut where they stand: the worn menu card (x 4-48, y 48-67) and the red onion (x 45.5-62.5, y 47.5-64.5).
//   a15_plate_slips           the spike of slips (cut x 32.5-59.5, y 36-57.5), set back-left at 82 % (x 3-25, y 31-49).
//   a16_plate_bell            the bell (cut x 53.5-78.5, y 46.5-59), set back-centre at 80 % (x 26-46, y 41-51).
//   a17_plate_glasses         the tray of glasses (cut x 24-82, y 43-62.5), set front-right at 62 % (x 62-98, y 50-62).
//   a18_plate_phone           the phone, where it lies (x 34-62, y 55.5-67): it arrives after the props have left.
//                             (The props were generated one at a time on the empty plate and overlapped, so each is cut from its own picture and re-set.)
//   a12_tent_blank, a13_tent_glow   the tent card macro (full stage): it lands with the one hero jelly, a12 -> a13 crossfades in 250 ms (saffron from
//                             here on); a13 is also cut (clipped around the card) to the small round table, left of the tumbler (x 64.5-80, y 68-76), as the lit card that stays.
//   a07_owner_state_weighing  after the first scene (P-02).      a08_owner_state_limit   at the third call, held through the headline (P-08, T-1).
//   a09_owner_state_relief    the turn (T-3).                    a10_owner_state_ease    Bill.
//   a46_clip_serve (a clip)   the Serve cut-in: the waiter sets the thali on the table (D-36); the still a20b_table7_forearm_down (the guest's arm at rest) is the stand-in if the clip is missing.
//   Percent of the 9:16 plate, measured on the owner's real pictures (2026-12-06); tune them in data.ts (OBJECTS) with ?dev=1. All plates must share ONE aspect (9:16) or the patches will not register with the base.
//
// DATA ATTRIBUTES THE SHELL READS (src/site/shell/useTracker.ts; the pinned stage cannot use in-flow wrappers, so these are invisible 1 px-wide boxes
// positioned by the track's percentage, inside the track and outside the sticky stage)
//   [data-chapter="scan|order|kitchen|serve|bill"]   five sentinels in order. Band-correct for the tracker's IntersectionObserver band (40 to 45 % of the
//                    viewport): chapter k is "current" exactly while the stage shows chapter k. Their ids are NOT on them: the anchors are separate.
//   #scan ... #bill  five anchors: where the tracker's links land (their top sits at the shell's scroll padding, so the page stops at the chapter's first
//                    pixel). In the static tier the chapter frames themselves carry both the id and data-chapter, as TrackerSection does.
//   [data-tracker-start]   one mark at the start of S4 (the lead appears): the tracker shows from here and stays.
//   The shell's fill range (`--s4-start`, `--s4-end`) comes from the first sentinel's top and the last one's bottom (= the track's bottom): the fill
//   starts 0.45 screen after Scan begins and ends exactly at the end, so it trails the nodes by about one node; a shell that wants it exact can read
//   [data-tracker-start] for the start.
//
// TEST IDS (kept from the S2 spike so its spec can run against the home page)
//   counter-track (data-enhanced, data-ready, data-phase, data-snap), counter-stage, counter-frame, counter-copy, counter-object (the five props:
//   data-object menuCard | redOnion | servingTray | slipSpike | serviceBell, data-exit 0-4, data-on, data-gone), phone-patch, tent-patch, tent-card
//   (the macro: visible from the landing, data-on), tally, tally-mark (data-on), tally-num, tally-slot-4 (empty), slot4-caption, status-strip,
//   status-block (data-lit, data-state), plan-chip, ai-line, room, room-blob (the stand-in only), static-pair, static-full, static-cleared, static-chapter,
//   static-end, static-tally, dev-overlay (only with ?dev=1: the frame rate, p, the beat, the last haptic; the same URL also names the stand-ins that are
//   still drawn flat, which in production are plain blocks with `data-art-standin`, as in src/site/art).
//
// RULES IT KEEPS: native scroll only (one passive scroll listener, no wheel or touch handler), no per-frame React state, transform and opacity only, no
// gradient (except the alpha mask of a patch's feathered edge) / glow / blur / emoji, 200 ms plain slides for every leaving object, jelly in exactly two
// places here (the tent card landing, the five Pehle -> Ab cards arriving once each), one mover at a time (skip, never stack), `tick` per tally mark and
// `success` once on the landing, nothing else, each with its visual twin, never going backwards.
// =====================================================================================================================================================

export default function Story() {
  const art: ArtMap = {};
  for (const key of ART_KEYS) {
    const slot = ART_SLOTS[key].find((candidate) => hasSlot(candidate));
    // alt="": every picture is decorative, the words beside it (the approved lines and their chips) carry the story.
    if (slot) art[key] = <Plate slot={slot} alt="" sizes={ART_SIZES} className={styles.pic} />;
  }
  // The Serve cut-in is the waiter's clip (A46, D-36), not a still: it plays once when the stage shows it, on its first frame otherwise and in the static tier.
  const serve = getClip('a46_clip_serve');
  if (serve) art.forearm = <ControlledClip clip={serve} alt="" className={styles.pic} />;
  return <StoryStage art={art} />;
}
