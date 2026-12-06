// The sound of the site's clips (D-37: the owner wants the clips' sound ON). One small store for the whole page, so every <ControlledClip> and the <SoundToggle> agree.
//
//   wanted   the visitor wants sound (true until he turns it off with the toggle; the choice is kept in localStorage `rm:v1:sound`, 'off' when he turned it off)
//   blocked  the browser refused to start a clip WITH sound (autoplay policy: no click, tap or key press on the page yet): the clip then plays muted, the toggle says so
//            ("Awaaz chalu") and the first click, tap or key press anywhere on the page unmutes it (that gesture is the permission)
// Reduced motion and the page's static tier play nothing, so there is no sound either. The files carry a quiet bed (a room tone and the clicks of the scene), normalised to -26 LUFS.
//
// Client only: `getSound()` before the page has mounted returns the default (wanted, not blocked), which is what the server rendered.

export interface SoundState {
  wanted: boolean;
  blocked: boolean;
}

const KEY = 'rm:v1:sound';
let state: SoundState = { wanted: true, blocked: false };
let loaded = false;
const listeners = new Set<() => void>();
let unlockArmed = false;

function load(): void {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    if (window.localStorage.getItem(KEY) === 'off') state = { wanted: false, blocked: false };
  } catch {
    /* the choice just will not be remembered */
  }
}

function emit(): void {
  for (const listener of [...listeners]) listener();
}

export function getSound(): SoundState {
  load();
  return state;
}

export const SERVER_SOUND: SoundState = { wanted: true, blocked: false };

export function subscribeSound(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The visitor turned the sound on or off (the toggle). Called inside his click, so the unmute that follows is allowed by the browser. */
export function setSoundWanted(wanted: boolean): void {
  load();
  state = { wanted, blocked: wanted ? false : state.blocked };
  try {
    if (wanted) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, 'off');
  } catch {
    /* ignore */
  }
  emit();
}

/** A clip could not start with sound: remember it, and unmute everything on the visitor's first gesture. */
export function markSoundBlocked(): void {
  load();
  if (state.blocked || !state.wanted) return;
  state = { ...state, blocked: true };
  emit();
  if (unlockArmed || typeof window === 'undefined') return;
  unlockArmed = true;
  const unlock = () => {
    unlockArmed = false;
    window.removeEventListener('click', unlock, true);
    window.removeEventListener('keydown', unlock, true);
    window.removeEventListener('pointerup', unlock, true);
    if (state.wanted && state.blocked) {
      state = { ...state, blocked: false };
      emit();
    }
  };
  window.addEventListener('click', unlock, true);
  window.addEventListener('keydown', unlock, true);
  window.addEventListener('pointerup', unlock, true);
}
