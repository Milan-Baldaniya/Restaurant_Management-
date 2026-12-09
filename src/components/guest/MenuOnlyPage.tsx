'use client';

import * as React from 'react';
import { useParams } from 'next/navigation';
import { EntButton, EntChip, EntIcon, EntSearch } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import type { Dietary } from '@/lib/services';
import type { GuestEntry } from '@/lib/guest-session';
import { LanguageSwitcher } from '@/components/restaurant/LanguageSwitcher';
import { MenuDishRow } from '@/components/restaurant/MenuDishRow';
import { MenuSection } from '@/components/restaurant/MenuSection';
import { OfferChips } from '@/components/restaurant/OfferChips';
import { RestaurantMark } from '@/components/restaurant/RestaurantBrand';
import { ThemeToggle } from '@/components/restaurant/ThemeToggle';
import { FoodLoader } from '@/components/ui/FoodLoader';
import styles from './menuOnly.module.css';
import { useMenuBrowse } from './useMenuBrowse';
import { useRestaurantTheming } from './useRestaurantTheming';
import { GuestMenuV2 } from './v2/GuestMenuV2';
import { useMenuVersion, type MenuVersion } from './v2/menu-version';

const DIETS: { value: Dietary; key: 'menu.vegShort' | 'menu.nonVegShort' | 'menu.eggShort'; icon: string }[] = [
  { value: 'veg', key: 'menu.vegShort', icon: 'eco' },
  { value: 'non_veg', key: 'menu.nonVegShort', icon: 'kebab_dining' },
  { value: 'egg', key: 'menu.eggShort', icon: 'egg_alt' },
];

const px44 = (theme: any) => theme.spacing(11);
/** What sticks to the top while scrolling: the category bar (a 44px chip, 8px above and below, a hairline) plus a little air. */
const STICKY_OFFSET = 80;

/**
 * The page a guest of a Free-plan restaurant lands on: the menu and nothing else. No table, no cart, no orders, no waiter call,
 * no name or mobile number to give first. It is the restaurant's own page (its logo, name and brand colour; never ours), so the
 * one rich moment is the brand band at the top; everything under it stays neutral and quiet, and the dishes read like a printed menu.
 */
function MenuOnlyPageV1({ entry }: { entry: GuestEntry }) {
  const { slug } = useParams<{ slug: string }>();
  const { t, locale, number } = useLocale();
  const { restaurant } = entry;
  useRestaurantTheming(restaurant);
  const browse = useMenuBrowse(slug, restaurant.id, STICKY_OFFSET);
  const { load, offers, visible, filtering } = browse;
  const shown = visible.reduce((n, c) => n + c.items.length, 0);

  return (
    <div className="min-h-dvh bg-surface text-on-surface">
      <a
        href="#main"
        className="absolute left-4 top-2 z-snackbar -translate-y-20 rounded-m3-sm bg-inverse-surface px-4 py-3 text-m3-label-large text-inverse-on-surface focus:translate-y-0"
      >
        {t('common.skipToContent')}
      </a>

      {/* The brand band: the restaurant's colour, used once. Language and theme sit on a surface pill so they read on any brand colour. */}
      <header className="rounded-b-m3-xl bg-primary-container text-on-primary-container" data-testid="menu-only-header">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 pb-6 pt-4 m3-medium:gap-6 m3-medium:px-6 m3-medium:pb-10">
          <div className="flex items-center justify-end">
            <div className="flex items-center gap-1 rounded-m3-full bg-surface p-1 text-on-surface">
              <LanguageSwitcher />
              <ThemeToggle />
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-4 m3-medium:gap-5" data-testid="restaurant-brand">
            <RestaurantMark name={restaurant.name} logoUrl={restaurant.logoUrl} size="lg" />
            <div className="flex min-w-0 flex-col gap-1">
              <h1 className={`${styles.name} m-0 break-words text-m3-headline-medium m3-medium:text-m3-display-small`}>{restaurant.name}</h1>
              {load.kind === 'ready' && browse.dishCount > 0 ? (
                <p className="m-0 text-m3-body-large">{browse.dishCount === 1 ? t('guestPortal.dishOne') : t('guestPortal.dishMany', { count: number(browse.dishCount) })}</p>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-5xl px-4 pb-16 m3-medium:px-6">
        {offers.length > 0 ? (
          <section aria-labelledby="offers-title" className="pt-6 m3-medium:pt-8">
            <h2 id="offers-title" className="m-0 mb-3 text-m3-title-medium">{t('guestPortal.offersTitle')}</h2>
            <OfferChips offers={offers} categories={browse.categories} tone="outlined" />
          </section>
        ) : null}

        {load.kind === 'ready' && browse.categories.length > 0 ? (
          <div className="flex flex-col gap-3 pt-6 m3-medium:pt-8 m3-expanded:flex-row m3-expanded:items-center m3-expanded:justify-between">
            <div className="m3-expanded:w-96">
              <EntSearch
                label={t('menu.searchLabel')}
                value={browse.search}
                onChange={(e: any) => browse.setSearch(e.target.value)}
                onClear={() => browse.setSearch('')}
                resultCount={filtering ? shown : undefined}
                width="100%"
              />
            </div>
            <div role="group" aria-label={t('menu.dietFilter')} className="flex flex-wrap gap-2" data-testid="diet-filters">
              {DIETS.map((d) => (
                <EntChip
                  key={d.value}
                  type="filter"
                  label={t(d.key)}
                  icon={d.icon}
                  selected={browse.diets.has(d.value)}
                  onClick={() => browse.toggleDiet(d.value)}
                  data-testid={`diet-${d.value}`}
                  sx={{ minHeight: px44, height: px44 }}
                />
              ))}
            </div>
          </div>
        ) : null}

        {load.kind === 'ready' && visible.length > 0 ? (
          <nav aria-label={t('menu.categories')} className="sticky top-0 z-sticky -mx-4 mt-4 border-b border-outline-variant bg-surface px-4 py-2 m3-medium:mx-0 m3-medium:px-0" data-testid="category-nav">
            <div className="no-scrollbar relative flex gap-2 overflow-x-auto">
              {visible.map((c) => {
                const active = c.id === browse.activeId;
                return (
                  <span key={c.id} data-category-active={active ? 'true' : undefined} className="shrink-0">
                    <EntChip
                      type="filter"
                      label={resolveLocalizedText(c.name, locale)}
                      selected={active}
                      aria-current={active ? 'true' : undefined}
                      data-testid={`category-${c.id}`}
                      sx={{ minHeight: px44, height: px44 }}
                      onClick={() => browse.goToCategory(c.id)}
                    />
                  </span>
                );
              })}
            </div>
          </nav>
        ) : null}

        {load.kind === 'loading' ? <FoodLoader fullScreen={false} text={t('common.loading')} /> : null}

        {load.kind === 'error' ? (
          <section className="flex flex-col items-start gap-3 py-8" data-testid="menu-error">
            <h2 className="m-0 text-m3-title-large">{t('menu.loadError')}</h2>
            <EntButton icon="refresh" onClick={browse.retry} sx={{ minHeight: px44 }}>{t('common.retry')}</EntButton>
          </section>
        ) : null}

        {load.kind === 'ready' && browse.categories.length === 0 ? (
          <section className="flex flex-col items-center gap-3 px-4 py-16 text-center" data-testid="menu-empty">
            <span aria-hidden="true" className="flex h-16 w-16 items-center justify-center rounded-m3-full bg-surface-container-high text-on-surface-variant">
              <EntIcon name="menu_book" size={32} />
            </span>
            <h2 className="m-0 text-m3-title-large">{t('guestPortal.emptyTitle')}</h2>
            <p className="m-0 max-w-sm text-m3-body-large text-on-surface-variant">{t('guestPortal.emptyBody')}</p>
          </section>
        ) : null}

        {load.kind === 'ready' && browse.categories.length > 0 && visible.length === 0 ? (
          <section className="flex flex-col items-start gap-3 py-8" data-testid="no-results">
            <h2 className="m-0 text-m3-title-large">{t('menu.noResults')}</h2>
            <EntButton variant="tonal" onClick={browse.clearFilters} sx={{ minHeight: px44 }}>{t('menu.clearFilters')}</EntButton>
          </section>
        ) : null}

        {visible.map((c) => (
          <MenuSection key={c.id} id={c.id} title={resolveLocalizedText(c.name, locale)} count={c.items.length} className="scroll-mt-20 pt-6 m3-medium:pt-8">
            {/* Two columns from a laptop up, with a hairline between them: the first column's rows end in it, so the grid reads as one ruled table. */}
            <ul className="m-0 grid list-none grid-cols-1 p-0 m3-expanded:grid-cols-2 m3-expanded:[&>li:nth-child(odd)]:border-e m3-expanded:[&>li:nth-child(odd)]:border-outline-variant">
              {c.items.map((item) => (
                <li key={item.id} className="min-w-0 border-t border-outline-variant">
                  {/* Nobody orders from this page, so a dish's sizes and extras are listed as plain text, with their prices. */}
                  <MenuDishRow item={item} showOptions />
                </li>
              ))}
            </ul>
          </MenuSection>
        ))}
      </main>
    </div>
  );
}

/**
 * The Free plan's menu page: the new menu (docs/menu/guest-v2-spec.md, read-only: no "+", pill, bell, orders or cart) when the address asked for it (`?menu=v2`,
 * remembered), else the page above, untouched. `version` is what `MenuPage` already worked out, so the page does not wait for a second answer.
 */
export function MenuOnlyPage({ entry, version }: { entry: GuestEntry; version?: MenuVersion }) {
  const own = useMenuVersion();
  return (version ?? own) === 'v2' ? <GuestMenuV2 entry={entry} /> : <MenuOnlyPageV1 entry={entry} />;
}
