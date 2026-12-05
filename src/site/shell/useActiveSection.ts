'use client';

import * as React from 'react';
import { NAV_LINKS, type NavLink } from './nav';

// The nav link of the section the visitor is reading (design-system-site.md section 5, the active link). One IntersectionObserver watches the
// target elements of every link (by id, see NAV_LINKS) through a thin reading line at 40 % of the viewport, the same place the order tracker
// reads its chapters; the link whose element crosses it is current. Between sections (the hero, the story's first acts, the closing call to
// action) no link is current, which is true. An element that is mounted later (a lazy stage) is picked up by a MutationObserver on <body>, the way
// useTracker does. Without IntersectionObserver nothing is current: the links are plain anchors and still work.

const LINE_MARGIN = '-40% 0px -59% 0px';

const same = (a: readonly unknown[], b: readonly unknown[]) => a.length === b.length && a.every((item, i) => item === b[i]);

export function useActiveSection(): NavLink['id'] | null {
  const [active, setActive] = React.useState<NavLink['id'] | null>(null);

  React.useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const owner = new Map<Element, NavLink['id']>();
    const crossing = new Set<Element>();
    let known: (Element | null)[] = [];
    let observer: IntersectionObserver | null = null;
    let frame = 0;

    const choose = () => {
      const current = NAV_LINKS.find((link) => [...crossing].some((el) => owner.get(el) === link.id));
      setActive(current ? current.id : null);
    };

    const onCross: IntersectionObserverCallback = (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) crossing.add(entry.target);
        else crossing.delete(entry.target);
      }
      choose();
    };

    const discover = () => {
      const found = NAV_LINKS.flatMap((link) => link.targets.map((id) => ({ id: link.id, el: document.getElementById(id) })));
      const elements = found.map((item) => item.el);
      if (same(elements, known)) return;
      observer?.disconnect();
      owner.clear();
      crossing.clear();
      known = elements;
      observer = new IntersectionObserver(onCross, { rootMargin: LINE_MARGIN });
      for (const { id, el } of found) {
        if (!el) continue;
        owner.set(el, id);
        observer.observe(el);
      }
    };

    const mutations = new MutationObserver(() => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        discover();
      });
    });
    mutations.observe(document.body, { childList: true, subtree: true });
    discover();

    return () => {
      window.cancelAnimationFrame(frame);
      mutations.disconnect();
      observer?.disconnect();
    };
  }, []);

  return active;
}
