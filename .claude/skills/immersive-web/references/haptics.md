# Haptics on the web (checked 2026-12-05)

## What exists

- **Vibration API** (`navigator.vibrate`): Chrome Android, Samsung Internet, UC, Opera. **Never in Safari/iOS** (WebKit opposes it). Firefox Android returns `true` but does nothing (since v79), desktop Chrome also returns `true`: the return value proves nothing.
- Chrome needs **sticky user activation** (`keydown`, `mousedown`, `pointerup` for touch, `touchend`). **Scrolling does not count**, so a visitor who has only swiped gets no carousel-snap haptic. Gate on `navigator.userActivation.hasBeenActive`; without it, a one-time `pointerup` listener. Calling too early prints a console "[Intervention] Blocked call to navigator.vibrate", so skip silently instead.
- Android drops it when: the app is not in the foreground, the ringer is silent (Chrome), Battery Saver is on, Do Not Disturb. **Never carry information by haptics alone.**
- Typical motors: key-click 10-20 ms is right; ERM spin-up 50-100 ms, LRA 10-60 ms; anecdotally pulses under ~20 ms are imperceptible on several phones. Android's own advice: if in doubt, choose no haptic.
- **iOS:** a `<input type="checkbox" switch>` toggled by a *real finger tap* on the switch or its label gives one system tick. Scripted `label.click()` worked on iOS 18.0-18.3, needed a real click from 18.4 (grant lasts about 1 s) and is reported untrusted from **iOS 26.5 (May 2026)** (WebKit PR 65327; not in Apple's release notes, so verify on a real iPhone). One tick only: no patterns, no scroll, nothing programmatic.
- **Libraries:** `web-haptics` 0.0.6 (MIT, 2.4 KB gz, SSR-safe) has a dead iOS path on 26.5+ and PWM intensity problems on Android: **do not ship**. `ios-haptics` 3.3.0 (MIT, 641 B) nests a real label + switch inside your element so the tap is trusted: optional, direct-tap targets only, after an iPhone test. `use-haptic` hard-depends on React 19 (we are on 18): no.
- **Standards:** the W3C Vibration draft (2026-05-21) is not expected to advance; WICG/web-haptics (Apr 2026, `navigator.playHaptics`) is early ideation with no browser position. Nothing has shipped.

## Our util (`src/lib/haptics.ts`, ~40 lines, client-only, no import-time side effects)

| Name | Pattern (ms, on/off) | Use |
|---|---|---|
| `tick` | [10] | carousel snap, language segment change (<= 1 per 80 ms) |
| `tap` | [20] | Add, buttons, toggles |
| `press` | [35] | primary CTA |
| `heavy` | [50] | rare snap-into-place |
| `longpress` | [30] | long press |
| `success` | [20, 50, 30] | QR scan done, order placed, form sent |
| `ticket` | [30, 90, 30] | kitchen ticket arrived |
| `error` | [50, 40, 50] | rejected action, form error |

Rules: total pattern <= 200 ms; >= 60 ms between events; no scroll-linked haptics except snap; no PWM/intensity (scale duration only); `navigator.vibrate(0)` on `visibilitychange` and unmount; always paired with a visual change.

**Gating (all must hold, otherwise do nothing, silently):** the visitor enabled it, coarse pointer, `'vibrate' in navigator`, page visible, `userActivation.hasBeenActive`, tier is not static.

**Toggle:** a `role="switch"` control shown **only when haptics are available**; stored in `localStorage['rm:v1:haptics']` (`'on'|'off'`), synced across tabs with the `storage` event; switching it on fires `tick` (that tap is also the activation). Default **on** only with a coarse pointer + the vibrate API + no `prefers-reduced-motion: reduce`. No `prefers-haptics` media feature exists; using reduced-motion as a default-off proxy is our own rule.

**iOS:** v1 gives visual spring feedback only. `ios-haptics` may be added on direct-tap targets (Add, language switch, toggle) once checked on a real iPhone (iOS 26.5+ and 27): the button's `onClick` must still fire and VoiceOver must ignore the overlay. No ticket or snap haptics on iOS.

## Testing

- Playwright: `page.addInitScript(() => { window.__vibrations = []; navigator.vibrate = (p) => { window.__vibrations.push(p); return true; }; })` before load, then `page.tap()` (a mobile project) to get activation; assert the recorded patterns. Set `localStorage['rm:v1:haptics']` in the init script for on/off cases.
- DevTools device mode does not emulate vibration. Real devices: `chrome://inspect` over USB shows the intervention message; test a Pixel (LRA), a Galaxy A15-class phone, an iPhone on iOS 26.5+, each with silent ringer, Battery Saver and "vibration off".
