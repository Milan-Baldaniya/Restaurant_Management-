// The browser side of `spring.ts`: plays the jelly wobble and the arrival on an element with the Web Animations API. One animation per element at a
// time: a new one cancels the one still running, so rapid hovers and taps never leave two animations fighting over the same property.
//
// The shape must sit on its bottom edge for any of this to look like jelly: the element has `transform-origin: 50% 100%` (see jelly.module.css), so
// its bottom stays exactly where it is while the top comes down, the sides bulge and the top rebounds.
import { arriveFrames, jellyFrames, type ArriveOptions, type JellyOptions } from './spring';

const running = new WeakMap<Element, Animation>();

function start(element: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions): void {
  running.get(element)?.cancel();
  const animation = element.animate(frames, options);
  running.set(element, animation);
  const forget = () => {
    if (running.get(element) === animation) running.delete(element);
  };
  animation.addEventListener('finish', forget, { once: true });
  animation.addEventListener('cancel', forget, { once: true });
}

/** True unless the visitor asked for less motion (the phone's setting, or the page's own "Halka mode" which writes `<html data-motion="static">`). */
export function motionAllowed(): boolean {
  if (typeof window === 'undefined') return false;
  if (document.documentElement.dataset.motion === 'static') return false;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Squash-and-stretch `element` once. Does nothing where the Web Animations API is missing or the amplitude is 0. */
export function playJelly(element: HTMLElement, options: JellyOptions): void {
  if (typeof element.animate !== 'function' || options.amplitude <= 0) return;
  start(
    element,
    jellyFrames(options).map(({ offset, scale }) => ({ offset, scale })),
    { duration: options.duration * 1000, easing: 'linear' },
  );
}

/** Rise into place and land with a wobble; `delay` (ms) staggers a row of cards. */
export function playArrive(element: HTMLElement, options: ArriveOptions & { delay?: number }): void {
  if (typeof element.animate !== 'function') return;
  start(
    element,
    arriveFrames(options).map(({ offset, translate, scale, opacity, easing }) => ({ offset, translate, scale, opacity, ...(easing ? { easing } : {}) })),
    { duration: (options.riseDuration + options.jelly.duration) * 1000, easing: 'linear', fill: 'backwards', delay: options.delay ?? 0 },
  );
}

/** Stops the wobble at once and returns the element to rest (a touch that turns into a scroll). */
export function cancelJelly(element: HTMLElement): void {
  running.get(element)?.cancel();
}
