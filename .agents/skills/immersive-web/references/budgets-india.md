# Budgets, test devices and Indian conditions (checked 2026-12-05)

## Who opens these pages

- **Android 94.7%, iOS 5.2%** of Indian mobile traffic (StatCounter, Nov 2026). Mobile 83.8%, desktop 15.6%. Chrome 90.7%, Opera 4.2% (probably Mini or data-saver), Safari 2.9%, UC 1.1%, Samsung Internet 0.65%, Firefox 0.24%. So: Chrome first; give Opera/UC the **static tier**; Samsung Internet is not a target of its own.
- Android 16 38%, 15 19%, 13 9.5%, 14 9.3%, 12 6.6%, 11 6.1%, 10 3.1%, 9 and older ~2.7%. Chrome 139+ needs Android 10, so those older phones stay on Chrome 138: gate anything new on capability.
- Best sellers: vivo (~20% of 2025 volume), Samsung second, MediaTek 47% of chipsets, sub-$100 phones 16% of shipments; Q3 2026 shipments fell 20% year on year, so old phones stay in use longer.
- Networks: medians are fast (TRAI Jan 2026: Jio ~267, Airtel ~232, Vi ~25 Mbps) but the tail is not (Ookla Q3 2026: p90 loaded latency 3.8x the median, p90 jitter 72 ms). Kitchens, basements and Vi connections live in the tail.
- Links opened from WhatsApp usually open in the default browser (mostly Chrome); some business links open in an in-app browser whose engine is undocumented. **Test with a real WhatsApp link** and log `navigator.userAgent` (`; wv)`), `navigator.userActivation`, `'vibrate' in navigator`.

## Test profiles

| Profile | CPU | Network | Use |
|---|---|---|---|
| **Lighthouse mobile default** (the gate) | 4x | Slow 4G: 1.6 Mbps, 150 ms RTT, Moto G Power 2022, 412x823 @1.75 | every phase gate |
| **Floor** | 6x | Slow 4G (same) | the page must stay usable: hero text + poster without JS/WebGL/haptics, INP <= 200 ms |
| **Typical** | 4x | Fast 4G: 9 Mbps, ~165 ms RTT | day-to-day checking |

Floor phone: a Galaxy A15-class device (Helio/Dimensity, 4 GB), or the nearest Redmi 13C/14C or Vivo Y-series you can buy. Add a Pixel (haptics) and a Galaxy A54/A55 or Redmi Note (mid-range). Calibrate the CPU multiplier if the dev machine is fast. Note PageSpeed Insights may use a milder CPU multiplier than local Lighthouse; use local runs for gates.

## Gates for the home page (docs/09-website.md holds the live numbers)

Measured 2026-12-05 on the same profile: Restonu `/` perf 65, LCP 7.0 s, TBT 400 ms, fonts 857 KB, scripts 520 KB, 1,471 KB total (RasoiDesk: 82, 3.6 s, 8 KB JS, 470 KB; Petpooja: 56, 8.9 s, 1,291 KB JS).

| | After the fonts fix | Ship | Ideal (after the layout diet) |
|---|---|---|---|
| Perf score | - | >= 85 | >= 90 |
| LCP | <= 3.5 s | <= 3.0 s | <= 2.0 s |
| TBT / INP | <= 300 ms | <= 200 ms | <= 150 ms |
| CLS | <= 0.02 | <= 0.02 | <= 0.02 |
| Fonts | <= 200 KB | <= 200 KB | <= 150 KB |
| First-load JS (gzip, `node scripts/check-landing-budget.mjs`) | shared + own | <= 250 KB | <= 150 KB |

Also: the route's own JS <= 90 KB gzip (<= 35 KB before the hero is interactive); the LCP image <= 80 KB; the critical path (HTML <= 30, CSS <= 40, JS, LCP image) <= 350 KB; each extra 100 KB on the LCP path costs ~0.5 s on 1.6 Mbps. The 3D/WebGL chunk, if there ever is one, is <= 250 KB gzip plus <= 1.5 MB of assets, and never in the first load.

## Indic type and text (Hindi, Gujarati)

- WebGL/canvas text has no Indic shaping (troika-three-text issue open since 2024; MSDF has none). **DOM text only**; put HTML over any 3D scene.
- Fonts: Noto Sans Devanagari and Gujarati as **static 400/700** (~50+53 KB and 37+37 KB; ~177 KB for both scripts) rather than variable (~232 KB), `preload: false`, loaded through `unicode-range` only when Hindi/Gujarati text renders. Stock Android already ships Noto Sans Devanagari and Gujarati, so the system fallback costs nothing. `font-display: swap` for headings.
- Vertical room: Noto Sans Devanagari's ink reaches +1.347 em above and -0.53 em below the baseline while `line-height: normal` is 1.304. So display line-height >= 1.35, body 1.6-1.7; a clipping reveal mask needs >= 0.5 em of top and >= 0.2 em of bottom padding (negative margin to compensate), or `overflow-clip-margin` (Chrome 90+, Firefox 102+, not Safari).
- Splitting: reveal by **word or line**. Wrapping part of a syllable in a span breaks its shape; `letter-spacing` opens gaps inside conjuncts. If a finer split is unavoidable use `Intl.Segmenter` graphemes (never `split('')`), and put `aria-label` on the parent. No typewriter effect on `[lang=hi|gu]`.
- `letter-spacing: 0` and `text-transform: none` on Indic text; tracking only on Latin eyebrows. `text-wrap: balance` on headings (Chrome 114+, Firefox 121+, Safari 17.5+); `pretty` is Chrome 117+/Safari 26 only.
- **Hinglish** (Roman-script Hindi, `hi-Latn`) is fine for CTAs and microcopy in the English file with `lang="hi-Latn"`; the guest menu stays in real Devanagari and Gujarati; no separate `hi-Latn` URLs; test it with TalkBack on a real phone.
