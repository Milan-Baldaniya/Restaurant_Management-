# Concept 2: Table 7

**One sentence:** The visitor types their restaurant's name onto Table 7's QR tent; scrolling, one camera glides along that table, the name rides every object that carries the order, and the last frame is their own table with a WhatsApp button.

**Ownable device (the swap test):** *Their own name and colour (5 swatches) printed on the tent, in frame 1*: live, DOM text in any script, sanitised (28 characters, no markup). The same decal rides the menu header, the kitchen ticket's "7", the bill folder and WhatsApp's "Mera restaurant: ___". Frame 1 has no brand to swap: the mark is the visitor's, on the product's real fields (`name`, `brandSeed`, `tableNumber` in `src/lib/services/types.ts`) and our own ticket, bell and folder; a competitor's logo would claim screens their product lacks. Limit: the trick is copyable, the table is not.

**Hero object and its state changes across the chapters:** the QR tent (cream card, steel base), blank in every plate, wearing the live decal: named and coloured, QR scanned (F2), echoed by the ticket's "7" (F4), beside the bell (F5), hero again with the bill folder (F6). The jaali light (SVG lattice) crosses every seam.

**Six storyboard frames:** portrait plates, high ones at 60 degrees (tent face legible); one CSS-sticky stage on native scroll; 1 vp = one phone screen; each row ends with its exit move, 0.35 vp (about 0.5 s); pops and jellies are time-based; slots 3-5 come after the story.

| Frame | Scroll (vp) | On screen | What moves | Asset | Copy slot(s) |
|---|---|---|---|---|---|
| F1 Hero | 0-1.1 | Medium close-up, low 50 mm: tent in focus wearing the typed name, long table to a soft lamp, window light left. Headline top-left, name field below, WhatsApp pill top right. | Hold 0-0.75; typing updates the decal, commit = 430 ms jelly. Move 0.75-1.1: pull-out, far layer 0.5x, jaali light sweeps the dissolve. | Still T1a (tent a cut-out); decal DOM/SVG | 1, 2 |
| F2 Scan | 1.1-2.85 | Medium to close-up, eye level 35 mm: faceless mannequin raises the phone to the tent, saffron screen warming the card. Headline upper third. | Scrub 1.1-2.5 (hold 1.5 s, 5 s push-in, hold 1.5 s); SVG QR (decor) draws on at the end. Move 2.5-2.85: orange iris from the screen becomes F3's. | Flow clip K1 (WebP frames); decal tracked | 6 |
| F3 Order | 2.85-4.0 | Medium, high, window key left: phone face-up, tumbler, tent soft; guest-menu UI with the name, no dish photos. Headline over empty wood. | Hold 2.85-3.65: rows arrive (430 ms spring); scripted "send" rings at 3.4. Move 3.65-4.0: tilt up. | Still O1; DOM phone UI | 7 |
| F4 Kitchen | 4.0-5.15 | Wide, low, lamp-lit, no jaali: tent soft in front, pass and wall screen sharp far away. Headline lower third. | Move 4.0-4.35: rack focus (plate crossfade). Ticket (screen card, no paper) pops in 350 ms with the tent's orange "7". Hold to 4.8; move 4.8-5.15: tilt down. | Stills T1a to T1b; DOM ticket | 8 |
| F5 Serve | 5.15-7.25 | Medium, high: bell front right; a sleeved mannequin forearm sets a lidded steel plate down. Headline top. | Scrub 5.15-6.4. Hold 6.4-6.9: bell live. Move 6.9-7.25: truck along the table to the folder. | Flow clip K2; bell cut-out | 9 |
| F6 Bill | 7.25-8.2 | Medium, high: closed bill folder, saunf dish, tent wearing the name. Headline top, CTA below. | Hold. Folder label lands in 430 ms; CTA arrives last (about 95% of the story); pin ends 8.2. | Still B; decal; DOM WhatsApp pill, call-back form | 10, 11, 12 |

**Interactions and haptics:** via `src/lib/haptics.ts`, `playJelly`, `playRing`; Android only, silent in the static tier. (1) Name and colour (F1): `tap`; twin: planted jelly and ring. (2) Bell (F5): `success`; twin: squash and 3 rings (the lab's Ting). (3) Ticket arrives (F4, on scroll): `ticket`; twin: the pop.

**What the owner must generate:** 8 stills (free; P0 from the calibration test; blank cards and screens; 4-6 variants each): T1a low hero, tent in focus, long table, blank wall screen and lamp far away; T1b edit, focus on the far end; A, A2 (calibration stills, 9:16); O1 high phone, tumbler, tent; S1 high table with bell, S2 edit with lidded steel plate set down; B closed bill folder, saunf dish. 2 clips (Flow, 8 s, 9:16, 3 takes each, 60-150 credits): K1 A to A2, K2 S1 to S2. We build: stage, glide, depth layers (Depth Anything V2 Small, never Large), decals (`matrix3d`), SVG QR and jaali, UI, WebP cutter, jelly kit; no three.js in v1.

**Phone reality:** S24: poster first (under 0.5 MB), chapters load one ahead; K1 and K2 are 96 WebP frames each (about 2 MB, UNVERIFIED: Lime Duo's 22 KB per frame) on one canvas drawn on scroll; transform and opacity only. Low-end Android (Save-Data, `deviceMemory` 4 or less, jank probe): clips become keyed stills with the same glide, no jaali, 2 layers; decals stay. Reduced motion or no JS: a designed poster, the F1 plate with a working name field, then six stacked plate cards (Scan to CTA), crossfades only, bell = one fading ring.

**Evidence of taste fit:**
- Pin A #41-#63, #164-#184; pin C #146, #324-#333, #480-#484: hero crosses the seam, next object enters from the edge, CTA last.
- Pin C #83-#87, #462-#483: cause to effect in 100 ms, 350 ms pop. Masque #1-#10: far layer 0.50x, UI about 6%. Savor: sticky stage, 0.24 vp crossfades; Apple: one CSS-sticky pin.
- Lime Duo #91-#97, #187-#199: colour out of the subject (our iris). Rasoidesk-interactions #128-#136: planted squash, bottom edge fixed.
- Avoids: RasoiDesk objects (no paper slip, receipt, rail, khata, corkboard, mascot; ticket = screen card, bill = closed folder), Hungry Tiger type, Dishoom/CRED gloss, flat ink figures, pixel HUD, garbled text.

**Risks and kill criterion:** F2, a DOM decal glued to a moving AI clip (planar track of 4 corners over 96 frames, UNVERIFIED; generated cards bend). Kill: on the S24 the decal drifts over 3 CSS px, or the mannequin morphs in all 3 takes. Fallback: K1 becomes a still glide A to A2, decal on stills only (rung 2, `strategy/self-questioning.md` Q8). Also: plates not reading as one table; the name field against the Android keyboard. Flow calibration pending.

**Build effort:** about 9 B-steps (foundations, hero and decal, stage, K1, UI, K2 and bell, CTA, tiers, phone QA). Riskiest: K1 scrub and tracking.
