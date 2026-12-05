'use client';

import * as React from 'react';
import { useHaptics } from '@/lib/useHaptics';
import type { HapticName } from '@/lib/haptics';
import { playJelly, playRing } from '@/site/motion/jelly';
import { springEasing, type JellyOptions } from '@/site/motion/spring';
import styles from './lab.module.css';

interface Settings {
  amplitude: number;
  frequency: number;
  decay: number;
  duration: number;
  /** The scale a pressed control sinks to (1 = no sink). */
  press: number;
  bounce: number;
  springDuration: number;
}

// Measured in Chrome (.research-tmp/measure-jelly.mjs): 3 wobbles a second with a decay of 6 gave +5.9%, -2.2%, +0.8% and was gone by 450 ms,
// a shy jelly. These give a first stretch of about 10%, then -6%, +3%, -2%, over about half a second.
const DEFAULTS: Settings = { amplitude: 0.14, frequency: 4, decay: 4.5, duration: 0.8, press: 0.955, bounce: 0.35, springDuration: 0.5 };

const SLIDERS: { key: keyof Settings; label: string; hint: string; min: number; max: number; step: number }[] = [
  { key: 'amplitude', label: 'Jelly kitna hile', hint: 'amplitude', min: 0, max: 0.3, step: 0.01 },
  { key: 'frequency', label: 'Kitni baar hile', hint: 'wobbles per second', min: 1, max: 6, step: 0.5 },
  { key: 'decay', label: 'Kitni jaldi ruke', hint: 'decay', min: 2, max: 14, step: 0.5 },
  { key: 'duration', label: 'Kitni der chale', hint: 'seconds', min: 0.3, max: 1.2, step: 0.05 },
  { key: 'press', label: 'Press kitna dabe', hint: 'scale while pressed', min: 0.8, max: 0.98, step: 0.005 },
  { key: 'bounce', label: 'Press ka uchhal', hint: 'spring bounce', min: 0, max: 0.7, step: 0.05 },
  { key: 'springDuration', label: 'Press ka samay', hint: 'spring seconds', min: 0.2, max: 1, step: 0.05 },
];

const STEPS = [
  { n: '1', title: 'Scan', line: 'Table ke QR par phone, bas.' },
  { n: '2', title: 'Order', line: 'Dish chuniye, bhej dijiye.' },
  { n: '3', title: 'Kitchen', line: 'Parchi nahi, screen par ticket.' },
];

/** A soft ring that follows the mouse with a lag and grows over anything marked `data-cursor`. Mouse only, and only while motion is on. */
function useCursor(enabled: boolean) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const el = ref.current;
    if (!enabled || !el || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    let x = 0;
    let y = 0;
    let targetX = 0;
    let targetY = 0;
    let scale = 1;
    let targetScale = 1;
    let frame = 0;
    let last = 0;
    let placed = false;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      const follow = 1 - Math.exp(-dt * 18);
      x += (targetX - x) * follow;
      y += (targetY - y) * follow;
      scale += (targetScale - scale) * (1 - Math.exp(-dt * 14));
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
      const moving = Math.abs(targetX - x) > 0.1 || Math.abs(targetY - y) > 0.1 || Math.abs(targetScale - scale) > 0.005;
      frame = moving ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      targetX = event.clientX;
      targetY = event.clientY;
      if (!placed) {
        x = targetX;
        y = targetY;
        placed = true;
        el.dataset.visible = 'true';
      }
      targetScale = (event.target as Element | null)?.closest('[data-cursor]') ? 1.9 : 1;
      wake();
    };
    const onLeave = () => {
      placed = false;
      el.dataset.visible = 'false';
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      el.dataset.visible = 'false';
    };
  }, [enabled]);
  return ref;
}

/**
 * A switch with its words beside it. The words are the button's name, so the page does not read them twice. `feedback` is the wobble, ring and
 * buzz of a tap: the switch that turns motion off has none, because the handler that plays them still sees the old setting on that very tap.
 */
function Toggle({ label, on, onChange, disabled = false, feedback = true }: { label: string; on: boolean; onChange: (on: boolean) => void; disabled?: boolean; feedback?: boolean }) {
  return (
    <div className={styles.toggle}>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        disabled={disabled}
        className={`${styles.switch} ${styles.press}`}
        data-jelly={feedback ? 'tick' : undefined}
        data-cursor
        onClick={() => onChange(!on)}
      >
        <span className={styles.thumb} />
      </button>
      <span aria-hidden="true">{label}</span>
    </div>
  );
}

function Ring({ count = 1 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={styles.ring} data-ring aria-hidden="true" />
      ))}
    </>
  );
}

export default function JellyLab() {
  const [settings, setSettings] = React.useState<Settings>(DEFAULTS);
  const [reduced, setReduced] = React.useState(false);
  const [userOff, setUserOff] = React.useState(false);
  const [veg, setVeg] = React.useState(true);
  const [chips, setChips] = React.useState<string[]>(['Veg']);
  const [count, setCount] = React.useState(2);
  // The text that was last copied: the "copied" note shows only while the settings still say the same thing.
  const [copiedJson, setCopiedJson] = React.useState('');
  const countRef = React.useRef<HTMLOutputElement>(null);
  const { available, enabled, fire, setEnabled } = useHaptics();

  const motionOff = reduced || userOff;
  // A page in its static tier never vibrates (haptics.ts), so the switch must not say "on" then.
  const hapticsOn = enabled && !motionOff;
  const cursorRef = useCursor(!motionOff);

  // The device setting is read after mount, so the server markup and the first client render are the same.
  React.useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  // The shared haptics rule: a page in its static tier never vibrates.
  React.useEffect(() => {
    if (motionOff) document.documentElement.dataset.motion = 'static';
    else delete document.documentElement.dataset.motion;
    return () => {
      delete document.documentElement.dataset.motion;
    };
  }, [motionOff]);

  const jelly: JellyOptions = React.useMemo(
    () => ({ amplitude: settings.amplitude, frequency: settings.frequency, decay: settings.decay, duration: settings.duration }),
    [settings.amplitude, settings.frequency, settings.decay, settings.duration],
  );
  const easing = React.useMemo(() => springEasing({ bounce: settings.bounce, duration: settings.springDuration }), [settings.bounce, settings.springDuration]);

  // One handler for every demo control: the element says what it is (`data-jelly` = the haptic it fires), this does the wobble, the ring and the buzz.
  const feedback = React.useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      const target = (event.target as HTMLElement).closest<HTMLElement>('[data-jelly]');
      if (!target) return;
      if (!motionOff) playJelly(target, jelly);
      target.querySelectorAll<HTMLElement>('[data-ring]').forEach((ring, i) => window.setTimeout(() => playRing(ring, { still: motionOff }), i * 120));
      fire((target.dataset.jelly || 'tap') as HapticName);
    },
    [motionOff, jelly, fire],
  );

  // The tilt is driven from a slot that never moves (so its box, and the hit test under the mouse, stay put) and drawn on the element inside it.
  const tilt = React.useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      const el = event.currentTarget;
      if (motionOff || event.pointerType !== 'mouse') return;
      const box = el.getBoundingClientRect();
      const px = (event.clientX - box.left) / box.width - 0.5;
      const py = (event.clientY - box.top) / box.height - 0.5;
      el.style.setProperty('--rx', `${(-py * 8).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${(px * 10).toFixed(2)}deg`);
      el.dataset.tilting = 'true';
    },
    [motionOff],
  );
  const untilt = React.useCallback((event: React.PointerEvent<HTMLElement>) => {
    event.currentTarget.dataset.tilting = 'false';
  }, []);

  const changeCount = (delta: number) => {
    setCount((c) => Math.min(9, Math.max(0, c + delta)));
    if (countRef.current && !motionOff) playJelly(countRef.current, jelly);
  };

  const json = JSON.stringify({ lab: 'jelly-1', ...settings, motion: motionOff ? 'off' : 'on', haptics: available ? (hapticsOn ? 'on' : 'off') : 'none' }, null, 2);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(json);
      setCopiedJson(json);
    } catch {
      setCopiedJson('');
    }
  };

  return (
    <div
      className={styles.lab}
      data-motion={motionOff ? 'off' : 'on'}
      style={{ '--spring-baked': easing, '--spring-dur': `${settings.springDuration}s`, '--press': settings.press } as React.CSSProperties}
      onClick={feedback}
    >
      <div ref={cursorRef} className={styles.cursor} data-visible="false" aria-hidden="true" />
      <main id="main" className={styles.wrap}>
        <header className={styles.head}>
          <p className={styles.kicker}>Sirf test page, site ka hissa nahi</p>
          <h1 className={styles.title}>Jelly lab</h1>
          <p className={styles.lead}>
            Buttons dabaiye, cards par hover kijiye, neeche sliders se feel badaliye. Jo pasand aaye, Settings copy dabakar mujhe bhej dijiye.
          </p>
        </header>

        <section className={styles.section} aria-labelledby="h-buttons">
          <h2 id="h-buttons" className={styles.h2}>1. Buttons</h2>
          <div className={styles.row}>
            <button type="button" className={`${styles.btn} ${styles.primary} ${styles.press}`} data-jelly="press" data-cursor>
              Order bhejo
              <Ring />
            </button>
            <button type="button" className={`${styles.btn} ${styles.outline} ${styles.press}`} data-jelly="tap" data-cursor>
              Menu dekho
              <Ring />
            </button>
            <button type="button" className={`${styles.btn} ${styles.ghost} ${styles.press}`} data-jelly="tick" data-cursor>
              Baad mein
              <Ring />
            </button>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="h-cards">
          <h2 id="h-cards" className={styles.h2}>2. Cards</h2>
          <div className={styles.cards}>
            {STEPS.map((step) => (
              <div key={step.n} className={styles.slot} onPointerMove={tilt} onPointerLeave={untilt}>
                <div className={styles.tilt}>
                  <button type="button" className={`${styles.card} ${styles.press}`} data-jelly="tap" data-cursor>
                    <span className={styles.cardNo}>{step.n}</span>
                    <span className={styles.cardTitle}>{step.title}</span>
                    <span className={styles.cardLine}>{step.line}</span>
                    <Ring />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.section} aria-labelledby="h-small">
          <h2 id="h-small" className={styles.h2}>3. Chhote controls</h2>
          <div className={styles.row}>
            <button
              type="button"
              role="switch"
              aria-checked={veg}
              aria-label="Sirf veg dikhao"
              className={`${styles.switch} ${styles.press}`}
              data-jelly="tick"
              data-cursor
              onClick={() => setVeg((v) => !v)}
            >
              <span className={styles.thumb} />
            </button>
            <span className={styles.switchLabel}>{veg ? 'Sirf veg' : 'Sab kuch'}</span>
            {['Veg', 'Jain', 'Spicy'].map((name) => {
              const on = chips.includes(name);
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={on}
                  className={`${styles.chip} ${styles.press}`}
                  data-jelly="tick"
                  data-cursor
                  onClick={() => setChips((list) => (on ? list.filter((c) => c !== name) : [...list, name]))}
                >
                  {name}
                </button>
              );
            })}
            <div className={styles.stepper} role="group" aria-label="Kitni plate">
              <button type="button" className={`${styles.step} ${styles.press}`} aria-label="Ek plate kam" data-jelly="tick" data-cursor onClick={() => changeCount(-1)}>
                −
              </button>
              <output ref={countRef} className={styles.count} aria-live="polite">
                {count}
              </output>
              <button type="button" className={`${styles.step} ${styles.press}`} aria-label="Ek plate zyada" data-jelly="tick" data-cursor onClick={() => changeCount(1)}>
                +
              </button>
            </div>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="h-ting">
          <h2 id="h-ting" className={styles.h2}>4. Ting</h2>
          <button type="button" className={`${styles.ting} ${styles.press}`} data-jelly="success" data-cursor aria-label="Ting, bell bajaiye">
            Ting
            <Ring count={3} />
          </button>
        </section>

        <section className={`${styles.section} ${styles.panel}`} aria-labelledby="h-tune">
          <h2 id="h-tune" className={styles.h2}>5. Feel ko tune kijiye</h2>
          <p className={styles.note}>
            Press ka spring switch ke gole mein sabse saaf dikhta hai. Button ya card par dekhna ho to pehle Jelly kitna hile ko 0 kijiye, nahi to jelly use dhak leta hai.
          </p>
          <div className={styles.fields}>
            {SLIDERS.map(({ key, label, hint, min, max, step }) => (
              <div key={key} className={styles.field}>
                <label htmlFor={`s-${key}`} className={styles.fieldLabel}>
                  {label} <span className={styles.hint}>({hint})</span>
                </label>
                <input
                  id={`s-${key}`}
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={settings[key]}
                  onChange={(event) => setSettings((s) => ({ ...s, [key]: Number(event.target.value) }))}
                />
                <output htmlFor={`s-${key}`} className={styles.value}>
                  {settings[key]}
                </output>
              </div>
            ))}
          </div>

          <div className={styles.toggles}>
            <Toggle
              label={reduced ? 'Halka mode (phone ki setting se)' : 'Halka mode: animation band'}
              on={motionOff}
              disabled={reduced}
              feedback={false}
              onChange={setUserOff}
            />
            {available ? (
              <Toggle label={motionOff ? 'Vibration (halka mode mein band)' : 'Vibration (haptics)'} on={hapticsOn} disabled={motionOff} onChange={setEnabled} />
            ) : null}
          </div>

          <div className={styles.actions}>
            <button type="button" className={`${styles.btn} ${styles.primary} ${styles.press}`} onClick={copy}>
              Settings copy
            </button>
            <button type="button" className={`${styles.btn} ${styles.outline} ${styles.press}`} onClick={() => setSettings(DEFAULTS)}>
              Reset
            </button>
            <span role="status" className={styles.status}>
              {copiedJson === json ? 'Copy ho gaya' : ''}
            </span>
          </div>
          <label htmlFor="json" className={styles.fieldLabel}>
            Settings (copy na ho to yahan se select karke bhejiye)
          </label>
          <textarea id="json" className={styles.json} readOnly rows={10} value={json} />
        </section>
      </main>
    </div>
  );
}
