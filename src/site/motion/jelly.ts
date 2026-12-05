// Plays the jelly wobble on an element (the browser side of `spring.ts`). One wobble per element at a time: a new tap cancels the one still
// running, so rapid taps never leave two animations fighting over the same property.
import { jellyFrames, type JellyOptions } from './spring';

const running = new WeakMap<Element, Animation>();

/** Squash-and-stretch `element` once. Does nothing where the Web Animations API is missing or the amplitude is 0. */
export function playJelly(element: HTMLElement, options: JellyOptions): void {
  if (typeof element.animate !== 'function' || options.amplitude <= 0) return;
  running.get(element)?.cancel();
  const animation = element.animate(
    jellyFrames(options).map(({ offset, scale }) => ({ offset, scale })),
    { duration: options.duration * 1000, easing: 'linear' },
  );
  running.set(element, animation);
  animation.addEventListener('finish', () => running.delete(element), { once: true });
}

/**
 * The visual twin of a haptic: a ring grows out of the element and fades. It is what a phone without vibration (and every desktop) gets in
 * place of the buzz, and with motion switched off it is a plain fade with no growth.
 */
export function playRing(ring: HTMLElement, { still }: { still: boolean }): void {
  if (typeof ring.animate !== 'function') return;
  ring.getAnimations().forEach((animation) => animation.cancel());
  ring.animate(
    still
      ? [{ opacity: 0.5 }, { opacity: 0 }]
      : [
          { opacity: 0.55, transform: 'scale(0.6)' },
          { opacity: 0, transform: 'scale(1.55)' },
        ],
    { duration: still ? 220 : 520, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' },
  );
}
