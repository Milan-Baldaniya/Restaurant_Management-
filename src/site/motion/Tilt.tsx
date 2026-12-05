'use client';

import * as React from 'react';
import { subscribeMotion } from '@/site/shell/motionMode';
import { motionAllowed } from './wobble';

// A slow pointer tilt of one framed picture, for the public website's hero: the box turns at most `max` degrees (3 by default) toward the mouse, as if the card
// were being looked at from a slight angle. Desktop only: it runs for a fine mouse that can hover, and only while the box is on screen; a touch screen, Halka mode
// (<html data-motion="static">) and prefers-reduced-motion never tilt it (and switching Halka on resets it at once). No React state is used per frame: one
// pointermove listener only stores the latest position, one requestAnimationFrame loop eases the box toward it (lerp 0.12) and writes ONE inline transform, and the
// loop stops by itself when the box is back at rest. Without the script the box is simply flat, which is also how it is first drawn.
//
//   <Tilt className={styles.tilt}><div className={frame}>...</div></Tilt>

export interface TiltProps {
  children: React.ReactNode;
  className?: string;
  /** The largest turn, in degrees, on each axis. Default 3. */
  max?: number;
}

const PERSPECTIVE = 1100;
const EASE = 0.12;
const REST = 0.004;

const clamp = (value: number) => Math.max(-1, Math.min(1, value));

export function Tilt({ children, className, max = 3 }: TiltProps) {
  const boxRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const box = boxRef.current;
    if (!box || typeof window.matchMedia !== 'function') return;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');

    let pointerX = 0;
    let pointerY = 0;
    let hasPointer = false;
    let visible = true;
    let frame = 0;
    // Where the box is (current) and where it is going (target), each in -1..1 per axis.
    let currentX = 0;
    let currentY = 0;
    let targetX = 0;
    let targetY = 0;

    const enabled = () => fine.matches && motionAllowed() && visible;

    const write = () => {
      if (Math.abs(currentX) < REST && Math.abs(currentY) < REST && targetX === 0 && targetY === 0) {
        box.style.transform = '';
        box.style.willChange = '';
        return false;
      }
      box.style.willChange = 'transform';
      box.style.transform = `perspective(${PERSPECTIVE}px) rotateX(${(-currentY * max).toFixed(3)}deg) rotateY(${(currentX * max).toFixed(3)}deg)`;
      return true;
    };

    const tick = () => {
      frame = 0;
      if (enabled() && hasPointer) {
        // One layout read per frame: the box's centre against the pointer, in half a box's width and height.
        const rect = box.getBoundingClientRect();
        targetX = clamp((pointerX - (rect.left + rect.width / 2)) / rect.width);
        targetY = clamp((pointerY - (rect.top + rect.height / 2)) / rect.height);
      } else {
        targetX = 0;
        targetY = 0;
      }
      currentX += (targetX - currentX) * EASE;
      currentY += (targetY - currentY) * EASE;
      if (Math.abs(targetX - currentX) < REST && Math.abs(targetY - currentY) < REST) {
        currentX = targetX;
        currentY = targetY;
      }
      const drawn = write();
      // Keep easing only while the box is still on its way; a new pointermove wakes the loop again, so an idle mouse costs nothing.
      if (drawn && (currentX !== targetX || currentY !== targetY)) frame = window.requestAnimationFrame(tick);
    };

    const wake = () => {
      if (frame === 0) frame = window.requestAnimationFrame(tick);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !enabled()) return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      hasPointer = true;
      wake();
    };

    // The mouse leaving the window: ease back to flat.
    const onLeave = () => {
      hasPointer = false;
      wake();
    };

    const reset = () => {
      hasPointer = false;
      currentX = 0;
      currentY = 0;
      targetX = 0;
      targetY = 0;
      if (frame !== 0) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
      box.style.transform = '';
      box.style.willChange = '';
    };

    // Switching Halka mode on (or the phone's reduced-motion setting) stops the tilt at once, mid-turn if need be.
    const onTier = () => {
      if (!motionAllowed()) reset();
    };

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver((entries) => {
        visible = entries[entries.length - 1]?.isIntersecting ?? true;
        if (!visible) hasPointer = false;
        wake();
      });
      observer.observe(box);
    }

    document.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);
    const stopTier = subscribeMotion(onTier);
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedQuery.addEventListener('change', onTier);

    return () => {
      document.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      reducedQuery.removeEventListener('change', onTier);
      stopTier();
      observer?.disconnect();
      reset();
    };
  }, [max]);

  return (
    <div ref={boxRef} className={className}>
      {children}
    </div>
  );
}
