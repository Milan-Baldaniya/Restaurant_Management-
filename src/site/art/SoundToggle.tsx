'use client';

import * as React from 'react';
import { SERVER_SOUND, getSound, setSoundWanted, subscribeSound } from './sound';
import styles from './soundToggle.module.css';

// The sound switch of the clips (D-37, sound.ts). Sound is ON by default; the visitor can turn it off here, and when the browser refused to start a clip with sound (no tap
// on the page yet) this says "Awaaz chalu" in saffron: one tap anywhere unmutes. Hidden in the page's static tier and under reduced motion (nothing plays there).
// The two labels: "Awaaz chalu" is the approved micro line (COPY.micro.sound); "Awaaz band" is NEW and waits for the owner's nod.

const ON_LABEL = 'Awaaz chalu';
const OFF_LABEL = 'Awaaz band';

export function SoundToggle({ className }: { className?: string }) {
  const sound = React.useSyncExternalStore(subscribeSound, getSound, () => SERVER_SOUND);
  const playing = sound.wanted && !sound.blocked;
  return (
    <button
      type="button"
      className={[styles.toggle, className].filter(Boolean).join(' ')}
      aria-pressed={playing}
      data-testid="sound-toggle"
      data-state={playing ? 'on' : sound.wanted ? 'blocked' : 'off'}
      onClick={() => setSoundWanted(!playing)}
    >
      <svg className={styles.icon} viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" />
        {playing ? <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /> : <path d="m16 9.5 4 5m0-5-4 5" />}
      </svg>
      <span>{playing ? OFF_LABEL : ON_LABEL}</span>
    </button>
  );
}
