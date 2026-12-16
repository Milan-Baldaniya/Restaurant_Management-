'use client';

import * as React from 'react';

const EDITABLE_SELECTOR = 'input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), [contenteditable="true"]';
const FALLBACK_ATTRIBUTE = 'data-mobile-keyboard-fallback';
const EDGE = 24;
const FALLBACK_DELAY = 180;

function isEditable(target: EventTarget | null): target is HTMLElement {
  return target instanceof HTMLElement && !!target.closest(EDITABLE_SELECTOR);
}

function isMobileViewport() {
  return window.innerWidth < 600 || window.navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches;
}

function viewportBounds() {
  const viewport = window.visualViewport;
  return {
    top: viewport?.offsetTop ?? 0,
    bottom: (viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight),
  };
}

function scrollable(element: HTMLElement) {
  const style = window.getComputedStyle(element);
  return /(auto|scroll|overlay)/.test(style.overflowY) && element.scrollHeight > element.clientHeight + 1;
}

function scrollRoot(target: HTMLElement): HTMLElement {
  const marked = target.closest<HTMLElement>('[data-mobile-scroll-root]');
  if (marked && scrollable(marked)) return marked;

  const dialogContent = target.closest<HTMLElement>('.MuiDialogContent-root');
  if (dialogContent && scrollable(dialogContent)) return dialogContent;

  let parent = target.parentElement;
  while (parent && parent !== document.body) {
    if (scrollable(parent)) return parent;
    parent = parent.parentElement;
  }

  return (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
}

function isObscured(target: HTMLElement, root: HTMLElement) {
  const bounds = viewportBounds();
  const rect = target.getBoundingClientRect();
  const rootRect = root === document.scrollingElement || root === document.documentElement ? null : root.getBoundingClientRect();
  const top = Math.max(bounds.top + 8, rootRect?.top ?? bounds.top + 8);
  const bottom = Math.min(bounds.bottom - EDGE, rootRect?.bottom ?? bounds.bottom - EDGE);
  return rect.top < top || rect.bottom > bottom;
}

function moveIntoView(target: HTMLElement) {
  const root = scrollRoot(target);
  const bounds = viewportBounds();
  const rect = target.getBoundingClientRect();
  const rootRect = root === document.scrollingElement || root === document.documentElement ? null : root.getBoundingClientRect();
  const top = Math.max(bounds.top + EDGE, rootRect?.top ?? bounds.top + EDGE);
  const bottom = Math.min(bounds.bottom - EDGE, rootRect?.bottom ?? bounds.bottom - EDGE);

  let delta = 0;
  if (rect.top < top) delta = rect.top - top;
  else if (rect.bottom > bottom) delta = rect.bottom - bottom;

  if (delta) root.scrollBy({ top: delta, behavior: 'auto' });
  return root;
}

function setFallback(enabled: boolean) {
  if (!enabled) document.documentElement.removeAttribute(FALLBACK_ATTRIBUTE);
  else document.documentElement.setAttribute(FALLBACK_ATTRIBUTE, 'true');
}

/** Keeps native fields usable when the virtual keyboard changes the visual viewport. */
export function MobileInputManager() {
  const activeRef = React.useRef<HTMLElement | null>(null);
  const frameRef = React.useRef<number | null>(null);
  const fallbackTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (!isMobileViewport()) return;

    const cancel = () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      if (fallbackTimerRef.current !== null) window.clearTimeout(fallbackTimerRef.current);
      frameRef.current = null;
      fallbackTimerRef.current = null;
    };

    const ensureVisible = () => {
      const target = activeRef.current;
      if (!target || !target.isConnected || document.activeElement !== target) return;

      const root = moveIntoView(target);
      frameRef.current = requestAnimationFrame(() => {
        frameRef.current = null;
        if (!isObscured(target, root)) return;

        root.scrollBy({ top: target.getBoundingClientRect().bottom - viewportBounds().bottom + EDGE, behavior: 'auto' });
        fallbackTimerRef.current = window.setTimeout(() => {
          fallbackTimerRef.current = null;
          if (document.activeElement === target && isObscured(target, root)) {
            setFallback(true);
            target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'auto' });
          }
        }, FALLBACK_DELAY);
      });
    };

    const onFocusIn = (event: FocusEvent) => {
      if (!isEditable(event.target)) return;
      activeRef.current = event.target.closest(EDITABLE_SELECTOR) as HTMLElement;
      cancel();
      ensureVisible();
    };

    const onFocusOut = () => {
      window.setTimeout(() => {
        if (!isEditable(document.activeElement)) {
          activeRef.current = null;
          cancel();
          setFallback(false);
        }
      }, 0);
    };

    const onViewportChange = () => {
      if (!activeRef.current) return;
      cancel();
      ensureVisible();
    };

    document.addEventListener('focusin', onFocusIn, true);
    document.addEventListener('focusout', onFocusOut, true);
    window.visualViewport?.addEventListener('resize', onViewportChange);
    window.visualViewport?.addEventListener('scroll', onViewportChange);
    window.addEventListener('resize', onViewportChange);

    return () => {
      cancel();
      document.removeEventListener('focusin', onFocusIn, true);
      document.removeEventListener('focusout', onFocusOut, true);
      window.visualViewport?.removeEventListener('resize', onViewportChange);
      window.visualViewport?.removeEventListener('scroll', onViewportChange);
      window.removeEventListener('resize', onViewportChange);
      setFallback(false);
    };
  }, []);

  return null;
}
