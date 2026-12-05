# D3 result: six concepts, four judges (2026-12-05)

Six concepts were written from six lenses (`concept-1-safar.md` ... `concept-6-wildcard.md`, each with an ownable device, six storyboard frames, asset list, phone reality, kill criterion) and scored 1-5 on seven criteria by four independent judges (owner-buyer, creative director, producer-engineer, red team), who were told to use the whole scale. Method and prompts: `../research/workflow-scripts/d3-concepts.js`. These are text storyboards; the visual board for G1 comes after the owner's Flow stills (a sketch would be judged as if it were the picture).

## Decision (recommended; the owner can veto at G1, 24 h silence rule; logged as D-A15)
- **Pick: Concept 4 "Ruka Rush"** (the mannequin documentary of a frozen 1:30 rush where only Table 7's order is alive: two clocks in one frame, golden window light with hanging dust = the rush, the saffron screen = the order's own time). **All four judges ranked it #1**; it is the only concept with taste fit 5/5 and memorability 5/5. It matches the G0 loves (mannequin documentary, one hero object that changes state, photoreal-cartoon look, cinematic restraint).
- **Stolen mechanic (D-A05, one only): "the felt arrival" from Concept 5, frame 4.** The visitor taps "Bhej dijiye" on the in-scene phone; 250 ms later (+-50) the kitchen ticket (Table 7 + the same lines) lands on the wall display with the `ticket` double pulse (ring + display light as the visual twin; the static tier shows the ticket already landed). Two judges named it (owner-buyer, red team). It replaces Ruka Rush's untouched timed light events in frames 2-3 with a cause the visitor makes, it answers the owner's "clicks pe haptics nahi" complaint, it is DOM only (no extra clip), and it lets the visitor do the product action on the page instead of the banned demo links.
- **Runner-up kept alive: Concept 5 "Ting"** (the steel bell that is the kitchen's real alert chime; 3 of 4 judges' #2). Its frames 1 + 4 are spiked together with the stolen mechanic (S3).
- **Not picked:** C3 *Awaaz* has the highest plain mean (3.93: feasibility 5, phone risk 4.75, voice fit 5) but taste fit 2: no film at all and a flat orange wall of 14 shouts that is the Hungry Tiger look he hates; its "whisper then loud" payoff stays on the shelf as a copy device (needs a product check below). C2 *Table 7* (the visitor types their restaurant name onto the tent) is the owner-buyer's #2 but fails the swap test (ownability 1.75: frame 1 carries no Restonu device). C1 *Safar* has the weakest feasibility (2) and phone risk (2), and its hero, a paper slip that ends as a stamped bill, is RasoiDesk's KOT/receipt family (veto risk). C6 *wildcard* reads as Dishoom-style menu nostalgia.
- **Why the judges' ranking and not the plain mean:** the mean treats feasibility and phone risk like taste. The owner's rule is quality and uniqueness first (D-07), so the judges' own rankings (unanimous on #1) decide; the weak columns of Ruka Rush (feasibility 3, phone risk 3) are the work list below.

## Scoreboard (mean of 4 judges; judge ranks are owner-buyer / creative director / producer-engineer / red team)
| # | Concept | Taste | Own | Clear | Feas | Phone | Voice | Mem | Mean | Ranks |
|---|---|---|---|---|---|---|---|---|---|---|
| 4 | Ruka Rush (film) | **5** | 3.75 | 3 | 3 | 3 | 3.5 | **5** | 3.75 | 1 / 1 / 1 / 1 |
| 5 | Ting (tactile) | 4 | 3.25 | 3 | 3.75 | 4 | 4 | 4 | 3.71 | 3 / 2 / 2 / 2 |
| 3 | Awaaz (type) | 2 | 3.75 | 3 | 5 | 4.75 | 5 | 4 | 3.93 | 4 / 3 / 4 / 3 |
| 6 | Wildcard (menu card) | 3 | 2.5 | 4.5 | 3.5 | 3.75 | 4.25 | 3 | 3.50 | 5 / 5 / 3 / 5 |
| 2 | Table 7 (tabletop) | 3.25 | 1.75 | 3.75 | 3.25 | 3.25 | 3.5 | 3.5 | 3.18 | 2 / 6 / 5 / 6 |
| 1 | Safar (journey) | 3.25 | 2.75 | 3.5 | 2 | 2 | 4 | 3.5 | 3.00 | 6 / 4 / 6 / 4 |

## What the judges say must change in Ruka Rush before any build (and the answer)
| Flag (who) | Answer |
|---|---|
| The Flow calibration result is missing, and it was run at 16:9 while the phone needs native 9:16: a centre crop of a 720p 16:9 clip is only ~405 px wide (all four) | Brief updated: add a 9:16 Still A and one 9:16 clip (10 credits); the owner reports where the visible watermark sits. Every concept keeps its still-pair fallback (a CSS push + 0.3 s crossfade). |
| All six concepts are the same Scan-Order-Kitchen-Serve-Bill skeleton in six costumes, which self-questioning Q3 says fails the swap test as an idea (red team) | The five steps are only the nav (tracker dock). The ownable device is the frozen room + dust + the one lit saffron screen; at G1 the swap test is run on each beat, not on the story. |
| DOM glued onto AI plates (QR, UI quads, brackets) can read as stickers (all four) | Overlays only on HOLDS (stills), never on moving footage; the spike measures drift on a real clip; kill at more than 3 CSS px; fallback = overlay on stills only. |
| Story act is 12.4 viewports and frame 1 stacks five copy slots (creative director, red team, citing Savor/Masque) | Story act at most ~8 vp (Savor's B2B lesson is ~6); frame 1 carries two copy slots (1 + 2), slot 4 and 5 move to frame 2; Free vs Pro and the honest line (slot 11) right after Scan. |
| 12 fps unique frames will step (red team, producer-engineer; Lime Duo trade-off) | The spike measures steps per wheel notch at 12 and 24 fps; default per `limeduo-brothmere-scrub.md`: shorten each act's scroll (about 1,450-1,900 px per act) rather than halve the fps. |
| Faceless frozen staff can read eerie or "statues"; the Mannequin-Challenge trope; "everything frozen except X" is a prompt models rarely obey (owner-buyer, red team) | At most three soft figures, backlit, never a face-on figure; test with 3 people at G1 (5-second memory test); if a figure drifts in three tries, that take is a still pair. |
| Five of six first impressions show no QR (red team) | Composite the real SVG QR (it encodes `wa.me`, never a `/r/` menu URL: D-02) into the poster, the static tier and the WhatsApp link card. |
| Pulses as punctuation turn into glow slop (creative director) | One pulse per chapter, none in the static tier; light events fire once on entering a hold. |
| Payload numbers are estimates: Lime Duo's phone frames measure 27-62 KB (producer-engineer) | The spike uses frames of that real size (about 28 KB at 540x960) and reports bytes, decode and memory on the S24 and a low-end phone. Budget 6-15 MB for four clips, then tiers. |
| Veo 3.1 Lite ranks #34 for image-to-video, Omni 1.2 #19 (producer-engineer) | The calibration already compares both; hero takes go to the better of the two, 4 clips x 3 tries stays inside the 12-clip cap. |
| Missing AI credit line in two concepts, crop-safe watermark geometry unmeasured (producer-engineer, red team) | "Kuch visuals AI se bane hain" on every closing frame; measure the watermark on the first 9:16 clip before composing anything 10% inside the edge. |
| Launch blockers shared by all: WhatsApp/call numbers empty (`CONTACT` in `src/lib/site.ts`), the `/platform/leads` inbox does not exist, no low-end Android result, copy-spine pick and Hinglish proofreading pending | Already on RESUME-HERE as owner items / B-leads; the spike runs on his low-end phone when it is available. |
| Concept 5 only: haptics, sound and `wa.me` inside WhatsApp's in-app browser are UNVERIFIED and that is where visitors arrive; `public/sounds/new-order.mp3` has no recorded provenance (git history starts with the initial commit) | S3 is opened from a real WhatsApp link on the S24; the owner confirms he owns the chime before it is used as site sound (sound stays opt-in, default muted). |

## Product facts to respect (checked in the code)
- The real kitchen ticket (`src/components/kds/KdsTicketCard.tsx`, `InstructionsBlock`) shows a guest's note in its own coloured block (warning container, sticky-note icon, label "instructions"), and its comment says a note is louder than the dishes. A site beat that returns the guest's whispered word on the kitchen ticket (C3's device) must mirror that block, not call it "the loudest strip"; keep it a candidate copy device, not a claim, until the owner confirms the wording.
- The kitchen chime exists (`src/components/kds/useChime.ts` plays `/sounds/new-order.mp3`); the lab's "Ting" is only a button with rings, so the bell and the felt arrival are not built yet.

## Next
1. **S2 film stage** (the C4 engine on stand-in 9:16 plates of realistic weight, with a built-in HUD like Lime Duo's `?hud`/`?glide`) and **S3 Ting** (frames 1 + 4: bell, send, 250 ms ticket, haptics), both hidden under `/lab`, tested, reviewed, deployed; the owner tries them on the S24 (and the low-end Android when it is there). They are throwaway but the engine is what B1 reuses.
2. When the Flow calibration stills arrive: the visual six-frame board of Ruka Rush made from his own stills, then **G1** (24 h silence rule).
