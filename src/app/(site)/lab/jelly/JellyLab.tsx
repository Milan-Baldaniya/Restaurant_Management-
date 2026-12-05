'use client';

import * as React from 'react';
import { useHaptics } from '@/lib/useHaptics';
import { Jelly, JellySettingsProvider } from '@/site/motion/Jelly';
import { JELLY_DEFAULTS, type JellySettings } from '@/site/motion/settings';
import styles from './lab.module.css';

const SLIDERS: { key: keyof JellySettings; label: string; hint: string; min: number; max: number; step: number }[] = [
  { key: 'amplitude', label: 'Jelly kitna hile', hint: 'press amplitude', min: 0, max: 0.3, step: 0.01 },
  { key: 'frequency', label: 'Kitni baar hile', hint: 'wobbles per second', min: 1, max: 6, step: 0.5 },
  { key: 'decay', label: 'Kitni jaldi ruke', hint: 'decay', min: 2, max: 14, step: 0.5 },
  { key: 'duration', label: 'Kitni der chale', hint: 'seconds', min: 0.3, max: 1.2, step: 0.05 },
  { key: 'hoverShare', label: 'Hover par kitna hile', hint: 'share of a press', min: 0, max: 1, step: 0.05 },
  { key: 'arriveRise', label: 'Neeche se kitna uthe', hint: 'arrive, px', min: 0, max: 60, step: 2 },
  { key: 'arriveDuration', label: 'Uthne mein kitna samay', hint: 'arrive, seconds', min: 0.2, max: 0.8, step: 0.02 },
];

const CARDS = [
  { title: 'Scan', line: 'Table ke QR par phone, bas.', tone: 'peach' },
  { title: 'Order', line: 'Dish chuniye, bhej dijiye.', tone: 'paper' },
  { title: 'Kitchen', line: 'Parchi nahi, screen par ticket.', tone: 'paper' },
  { title: 'Serve', line: 'Guest apne phone par status dekhta hai.', tone: 'paper' },
  { title: 'Bill', line: 'Payment counter par: Cash ya UPI.', tone: 'peach' },
  { title: 'Free', line: 'Menu aur QR, bina order ke.', tone: 'paper' },
] as const;

/**
 * A switch with its words beside it. The words are the button's name, so the page does not read them twice. It is a plain control: jelly is only
 * for cards, the main call to action and one hero object, so a switch gets a quick press and nothing else.
 */
function Toggle({ label, on, onChange, disabled = false }: { label: string; on: boolean; onChange: (on: boolean) => void; disabled?: boolean }) {
  return (
    <div className={styles.toggle}>
      <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} className={`${styles.switch} ${styles.plain}`} onClick={() => onChange(!on)}>
        <span className={styles.thumb} />
      </button>
      <span aria-hidden="true">{label}</span>
    </div>
  );
}

export default function JellyLab() {
  const [settings, setSettings] = React.useState<JellySettings>(JELLY_DEFAULTS);
  const [reduced, setReduced] = React.useState(false);
  const [userOff, setUserOff] = React.useState(false);
  const [veg, setVeg] = React.useState(true);
  const [chips, setChips] = React.useState<string[]>(['Veg']);
  const [count, setCount] = React.useState(2);
  const [replay, setReplay] = React.useState(0);
  // The text that was last copied: the "copied" note shows only while the settings still say the same thing.
  const [copiedJson, setCopiedJson] = React.useState('');
  const { available, enabled, setEnabled } = useHaptics();

  const motionOff = reduced || userOff;
  // A page in its static tier never vibrates (haptics.ts), so the switch must not say "on" then.
  const hapticsOn = enabled && !motionOff;

  // The device setting is read after mount, so the server markup and the first client render are the same.
  React.useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  // The shared haptics rule, and the switch every Jelly reads: a page in its static tier does not move and does not vibrate.
  React.useEffect(() => {
    if (motionOff) document.documentElement.dataset.motion = 'static';
    else delete document.documentElement.dataset.motion;
    return () => {
      delete document.documentElement.dataset.motion;
    };
  }, [motionOff]);

  const json = JSON.stringify({ lab: 'jelly-2', ...settings, motion: motionOff ? 'off' : 'on', haptics: available ? (hapticsOn ? 'on' : 'off') : 'none' }, null, 2);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(json);
      setCopiedJson(json);
    } catch {
      setCopiedJson('');
    }
  };

  return (
    <JellySettingsProvider value={settings}>
      <div className={styles.lab} data-motion={motionOff ? 'off' : 'on'}>
        <main id="main" className={styles.wrap}>
          <header className={styles.head}>
            <p className={styles.kicker}>Sirf test page, site ka hissa nahi</p>
            <h1 className={styles.title}>Jelly lab</h1>
            <p className={styles.lead}>
              Jelly sirf cards, main button aur Ting par hai, baaki chhote controls plain hain. PC par card par mouse le jaiye, phone par card dabaiye aur neeche scroll
              kijiye.
            </p>
          </header>

          <section className={styles.section} aria-labelledby="h-buttons">
            <h2 id="h-buttons" className={styles.h2}>1. Buttons</h2>
            <div className={styles.row}>
              <Jelly inline>
                <button type="button" className={`${styles.btn} ${styles.primary}`}>Order bhejo</button>
              </Jelly>
              <Jelly inline>
                <button type="button" className={`${styles.btn} ${styles.secondary}`}>Menu dekho</button>
              </Jelly>
              <button type="button" className={`${styles.btn} ${styles.ghost} ${styles.plain}`}>Baad mein</button>
            </div>
          </section>

          <section className={styles.section} aria-labelledby="h-cards">
            <div className={styles.sectionHead}>
              <h2 id="h-cards" className={styles.h2}>2. Cards</h2>
              <button type="button" className={`${styles.link} ${styles.plain}`} onClick={() => setReplay((n) => n + 1)}>
                Arrive dobara dikhao
              </button>
            </div>
            <div className={styles.cards} key={replay}>
              {CARDS.map((card, i) => (
                <Jelly key={card.title} arrive={i % 3} arriveNow={replay > 0}>
                  <button type="button" className={styles.card} data-tone={card.tone}>
                    <span className={styles.cardTitle}>{card.title}</span>
                    <span className={styles.cardLine}>{card.line}</span>
                  </button>
                </Jelly>
              ))}
            </div>
          </section>

          <section className={styles.section} aria-labelledby="h-small">
            <h2 id="h-small" className={styles.h2}>3. Chhote controls (yahan jelly nahi)</h2>
            <div className={styles.row}>
              <button type="button" role="switch" aria-checked={veg} aria-label="Sirf veg dikhao" className={`${styles.switch} ${styles.plain}`} onClick={() => setVeg((v) => !v)}>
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
                    className={`${styles.chip} ${styles.plain}`}
                    onClick={() => setChips((list) => (on ? list.filter((c) => c !== name) : [...list, name]))}
                  >
                    {name}
                  </button>
                );
              })}
              <div className={styles.stepper} role="group" aria-label="Kitni plate">
                <button type="button" className={`${styles.step} ${styles.plain}`} aria-label="Ek plate kam" onClick={() => setCount((c) => Math.max(0, c - 1))}>
                  −
                </button>
                <output className={styles.count} aria-live="polite">
                  {count}
                </output>
                <button type="button" className={`${styles.step} ${styles.plain}`} aria-label="Ek plate zyada" onClick={() => setCount((c) => Math.min(9, c + 1))}>
                  +
                </button>
              </div>
            </div>
          </section>

          <section className={styles.section} aria-labelledby="h-ting">
            <h2 id="h-ting" className={styles.h2}>4. Ting</h2>
            <Jelly inline haptic="success">
              <button type="button" className={styles.ting} aria-label="Ting, bell bajaiye">
                Ting
              </button>
            </Jelly>
          </section>

          <section className={`${styles.section} ${styles.panel}`} aria-labelledby="h-tune">
            <h2 id="h-tune" className={styles.h2}>5. Feel ko tune kijiye</h2>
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
              <Toggle label={reduced ? 'Halka mode (phone ki setting se)' : 'Halka mode: animation band'} on={motionOff} disabled={reduced} onChange={setUserOff} />
              {available ? (
                <Toggle label={motionOff ? 'Vibration (halka mode mein band)' : 'Vibration (haptics)'} on={hapticsOn} disabled={motionOff} onChange={setEnabled} />
              ) : null}
            </div>

            <div className={styles.actions}>
              <button type="button" className={`${styles.btn} ${styles.primary} ${styles.plain}`} onClick={copy}>
                Settings copy
              </button>
              <button type="button" className={`${styles.btn} ${styles.secondary} ${styles.plain}`} onClick={() => setSettings(JELLY_DEFAULTS)}>
                Reset
              </button>
              <span role="status" className={styles.status}>
                {copiedJson === json ? 'Copy ho gaya' : ''}
              </span>
            </div>
            <label htmlFor="json" className={styles.fieldLabel}>
              Settings (copy na ho to yahan se select karke bhejiye)
            </label>
            <textarea id="json" className={styles.json} readOnly rows={12} value={json} />
          </section>
        </main>
      </div>
    </JellySettingsProvider>
  );
}
