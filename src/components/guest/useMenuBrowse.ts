'use client';

import * as React from 'react';
import { resolveLocalizedText, useLocale } from '@/i18n';
import { canOrder } from '@/lib/ordering/cart-lines';
import { getServices, type Dietary, type MenuCategory, type MenuItem, type Offer } from '@/lib/services';

export type MenuLoad = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; categories: MenuCategory[]; offers: Offer[] };

const NO_CATEGORIES: MenuCategory[] = [];
const NO_OFFERS: Offer[] = [];

export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Everything a guest does to a menu before choosing: it loads, can be searched and filtered by diet, and keeps track of which
 * category is under the sticky bar as the page scrolls. Shared by the ordering menu and the menu-only page, which differ only in
 * what they draw around a dish.
 *
 * `stickyOffset` is the height in px of what sticks to the top of the page; a section counts as "current" once it passes it.
 *
 * `single` (the new guest menu, docs/menu/guest-v2-spec.md): the page shows ONE category at a time, so nothing is scrolled to or watched: `activeId` is the
 * category the guest chose (the first one until then), taken from ALL the categories, so a diet filter that leaves a category empty does not move the guest
 * to another one; `goToCategory` only chooses. The old menus keep the scroll-spy.
 */
export function useMenuBrowse(slug: string, restaurantId: string | undefined, stickyOffset: number, { single = false }: { single?: boolean } = {}) {
  const { locale } = useLocale();
  const [load, setLoad] = React.useState<MenuLoad>({ kind: 'loading' });
  const [attempt, setAttempt] = React.useState(0);
  const [search, setSearch] = React.useState('');
  const [diets, setDiets] = React.useState<Set<Dietary>>(new Set());
  const [activeCategory, setActiveCategory] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!restaurantId) return;
    let cancelled = false;
    setLoad({ kind: 'loading' });
    const { menu } = getServices(slug);
    Promise.all([menu.getMenu(restaurantId), menu.getOffers(restaurantId)])
      .then(([categories, offers]) => !cancelled && setLoad({ kind: 'ready', categories, offers }))
      .catch(() => !cancelled && setLoad({ kind: 'error' }));
    return () => {
      cancelled = true;
    };
  }, [slug, restaurantId, attempt]);

  const categories = load.kind === 'ready' ? load.categories : NO_CATEGORIES;
  const offers = load.kind === 'ready' ? load.offers : NO_OFFERS;

  const visible = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    const matches = (item: MenuItem) => {
      if (diets.size > 0 && !(item.dietary && diets.has(item.dietary))) return false;
      if (!q) return true;
      return [resolveLocalizedText(item.name, locale), resolveLocalizedText(item.name, 'en'), resolveLocalizedText(item.description, locale)].some((s) => s.toLowerCase().includes(q));
    };
    return categories.map((c) => ({ ...c, items: c.items.filter(matches) })).filter((c) => c.items.length > 0);
  }, [categories, search, diets, locale]);

  const filtering = search.trim() !== '' || diets.size > 0;
  const popular = React.useMemo(() => categories.flatMap((c) => c.items).filter((i) => i.isPopular && canOrder(i)), [categories]);
  const dishCount = React.useMemo(() => categories.reduce((n, c) => n + c.items.length, 0), [categories]);

  // The category bar highlights whatever section is under it as the page scrolls.
  React.useEffect(() => {
    if (single || visible.length === 0) return;
    const sections = visible.map((c) => document.getElementById(`cat-${c.id}`)).filter((el): el is HTMLElement => !!el);
    const observer = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setActiveCategory(top.target.id.replace('cat-', ''));
      },
      { rootMargin: `-${stickyOffset}px 0px -60% 0px` },
    );
    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [visible, stickyOffset, single]);

  const activeId = single
    ? activeCategory && categories.some((c) => c.id === activeCategory)
      ? activeCategory
      : categories[0]?.id
    : activeCategory && visible.some((c) => c.id === activeCategory)
      ? activeCategory
      : visible[0]?.id;
  React.useEffect(() => {
    // Keep the highlighted chip in view in the horizontal bar.
    document.querySelector('[data-category-active="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
  }, [activeId]);

  const toggleDiet = React.useCallback(
    (d: Dietary) =>
      setDiets((prev) => {
        const next = new Set(prev);
        if (next.has(d)) next.delete(d);
        else next.add(d);
        return next;
      }),
    [],
  );

  const clearFilters = React.useCallback(() => {
    setSearch('');
    setDiets(new Set());
  }, []);

  /** Only the diet filter off, the search kept: the "All" diet tab of the new menu. */
  const clearDiets = React.useCallback(() => setDiets((prev) => (prev.size === 0 ? prev : new Set())), []);

  const goToCategory = React.useCallback(
    (id: string) => {
      setActiveCategory(id);
      if (!single) document.getElementById(`cat-${id}`)?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    },
    [single],
  );

  return {
    load,
    retry: () => setAttempt((n) => n + 1),
    categories,
    offers,
    visible,
    popular,
    dishCount,
    filtering,
    search,
    setSearch,
    diets,
    toggleDiet,
    clearDiets,
    clearFilters,
    activeId,
    goToCategory,
  };
}

export type MenuBrowse = ReturnType<typeof useMenuBrowse>;
