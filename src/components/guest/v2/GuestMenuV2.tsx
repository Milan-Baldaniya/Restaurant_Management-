'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { EntButton } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import { readGuest, type GuestEntry } from '@/lib/guest-session';
import { categoryIconOf } from '@/lib/menu/category-icons';
import { guestDetailsRequired, type MenuItem } from '@/lib/services';
import { useCart, useCartPricing } from '@/store/cart.store';
import { CartLines } from '@/components/restaurant/CartLines';
import { PriceBreakdown } from '@/components/restaurant/PriceBreakdown';
import { StickyCartBar } from '@/components/restaurant/StickyCartBar';
import { FoodLoader } from '@/components/ui/FoodLoader';
import { useMenuBrowse } from '../useMenuBrowse';
import { useRestaurantTheming } from '../useRestaurantTheming';
import { CategoryBand } from './CategoryBand';
import { DietTabs } from './DietTabs';
import { DishSection } from './DishSection';
import { DishSheet } from './DishSheet';
import { PAGE_X, pageWidth } from './layout';
import { MenuButton } from './MenuButton';
import { POPULAR_ID, dietKinds, pageView, showsDietTabs, showsLibraryNote, showsPopular } from './menu-model';
import { OfferLine } from './OfferLine';
import { ReviewCard } from './ReviewCard';
import { ReviewSheet } from './ReviewSheet';
import { SearchRow } from './SearchRow';
import { TopBar } from './TopBar';
import { useGuestReview } from './useGuestReview';
import { useMenuTheme } from './useMenuTheme';

/** The band's height before it has been measured: 56 px. */
const BAND_HEIGHT = 56;

/**
 * The new guest menu (docs/menu/guest-v2-spec.md and CONTRACT-F.md), built to the reference: a cream ground in the restaurant's own colour deepened (the `--menu-*`
 * variables of `useMenuTheme`, set on this root), for a restaurant that takes orders and for a Free one that only shows its menu (`entry.restaurant.features.ordering`
 * false: no cart, waiter, orders, order panel, and the drawer is read-only). It draws the same data through the same logic as the current menu: `useMenuBrowse` (loading,
 * search, diet filter, the chosen category), the cart store, offers, `isOrderable`. Only the drawing is new.
 *
 * Top to bottom: the top bar (name, logo, search, cart, more), the offer strip, the search row (when open), the sticky deep category band, the chosen category's name
 * centred with the diet tabs under it, then ONE grid of dish cards. The page shows one category at a time: Popular (first, when there are popular dishes), a category, or,
 * while a search is typed, "Results" from every category. A card opens its dish in the drawer (`DishSheet`); the page has no way to order but the drawer, and the cart
 * button, the bar at the bottom of a phone and the docked order panel (from 1200 px) are the way to the cart.
 */
export function GuestMenuV2({ entry }: { entry: GuestEntry }) {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { t, locale, currency } = useLocale();
  const cart = useCart();
  const { vars } = useMenuTheme();
  const { restaurant } = entry;
  const ordering = restaurant.features?.ordering !== false;
  useRestaurantTheming(restaurant);
  const review = useGuestReview(entry);

  // Where the backend still identifies a guest by mobile number, they leave their details before the menu (only a menu that takes orders asks).
  const needsDetails = ordering && guestDetailsRequired(slug) && !readGuest();
  React.useEffect(() => {
    if (needsDetails) router.replace(`/r/${slug}/customer`);
  }, [needsDetails, router, slug]);

  const [bandHeight, setBandHeight] = React.useState(BAND_HEIGHT);
  const browse = useMenuBrowse(slug, restaurant.id, 0, { single: true });
  const { load, categories, offers, visible, popular, search, setSearch, diets, toggleDiet, clearDiets, clearFilters, activeId, goToCategory, retry } = browse;
  const pricing = useCartPricing(restaurant.taxRateBps, offers);
  const cartHref = `/r/${slug}/cart`;

  // The dish in the drawer: it stays set after the drawer closes so it can fade away with its content; only `sheetOpen` says whether it shows.
  const [sheetItem, setSheetItem] = React.useState<MenuItem | null>(null);
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const openSheet = React.useCallback((item: MenuItem) => {
    setSheetItem(item);
    setSheetOpen(true);
  }, []);

  const iconById = React.useMemo(() => new Map(categories.map((c) => [c.id, categoryIconOf(c)] as const)), [categories]);
  const iconOf = (item: MenuItem) => iconById.get(item.categoryId) ?? categoryIconOf({});
  const kinds = React.useMemo(() => dietKinds(categories), [categories]);

  const ready = load.kind === 'ready';
  const searching = search.trim() !== '';
  // Popular is what a guest sees first when the menu has popular dishes; picking a category leaves it (and a search hides its tab while the results are shown).
  const [popularChosen, setPopularChosen] = React.useState(true);
  const view = pageView({ searching, popularChosen, activeId, visible, popular, diets });
  const withPopular = ready && showsPopular(popular.length, searching);
  const showTabs = ready && !searching && showsDietTabs(kinds);

  // Search: a row under the offer strip. Closing it (the toggle, Escape) clears what was typed, so no filter stays on that the guest can no longer see.
  const [searchOpen, setSearchOpen] = React.useState(false);
  const searchToggleRef = React.useRef<HTMLButtonElement>(null);
  const searchId = React.useId();
  const closeSearch = () => {
    setSearchOpen(false);
    setSearch('');
  };
  // The diet tabs are not shown beside the results, so a diet chosen before the search would filter them unseen: typing a search puts the diet back on All.
  const changeSearch = (value: string) => {
    setSearch(value);
    if (value.trim() !== '' && diets.size > 0) clearDiets();
  };

  // Choosing a tab: Popular, or a category. After the new list is drawn the page scrolls back to its title if the guest had scrolled past it.
  const contentRef = React.useRef<HTMLDivElement>(null);
  const scrollToTitle = React.useRef(false);
  const selectTab = (id: string) => {
    if (searching) closeSearch();
    scrollToTitle.current = true;
    if (id === POPULAR_ID) {
      setPopularChosen(true);
      return;
    }
    setPopularChosen(false);
    goToCategory(id);
  };
  React.useEffect(() => {
    if (!scrollToTitle.current) return;
    scrollToTitle.current = false;
    const el = contentRef.current;
    if (el && el.getBoundingClientRect().top < bandHeight) el.scrollIntoView({ block: 'start', behavior: 'auto' });
  }, [view.tabId, bandHeight]);

  const titleId = React.useId();
  const title =
    view.kind === 'results'
      ? t('guestMenuV2.results')
      : view.kind === 'popular'
        ? t('menu.popular')
        : (() => {
            const chosen = categories.find((c) => c.id === view.tabId);
            return chosen ? resolveLocalizedText(chosen.name, locale) : '';
          })();

  const widthClass = pageWidth(ordering);
  const hasMenu = ready && categories.length > 0;

  return (
    <div
      className="flex min-h-dvh flex-col bg-[var(--menu-ground)] text-[color:var(--menu-ink)]"
      data-testid="menu-v2"
      style={{ ...vars, '--band-h': `${bandHeight}px` } as React.CSSProperties}
    >
      <a
        href="#main"
        className="absolute left-4 top-2 z-snackbar -translate-y-20 rounded-m3-sm bg-inverse-surface px-4 py-3 text-m3-label-large text-inverse-on-surface focus:translate-y-0"
      >
        {t('common.skipToContent')}
      </a>

      <TopBar
        entry={entry}
        ordering={ordering}
        widthClass={widthClass}
        cartCount={cart.count}
        cartHref={cartHref}
        searchOpen={searchOpen}
        searchPanelId={searchId}
        onToggleSearch={() => (searchOpen ? closeSearch() : setSearchOpen(true))}
        searchToggleRef={searchToggleRef}
        onRateUs={review.available ? () => review.start() : undefined}
      />

      <div className={`${widthClass} flex-1`}>
        {/* The order panel is only beside the menu of a restaurant that takes orders: a Free menu is one column, the whole width of the page. */}
        <div className={`grid gap-6 ${ordering ? 'm3-large:grid-cols-[minmax(0,1100px)_22rem] m3-large:gap-8 m3-large:pe-8' : ''}`}>
          <main id="main" className={`min-w-0 ${ordering && cart.count > 0 ? 'pb-28' : 'pb-12'}`}>
            {/* The offer strip, the search row, the band and the title arrive together with the dishes (the loader stands in until then), so nothing already on the screen is pushed down. */}
            {ready ? <OfferLine offers={offers} categories={categories} ordering={ordering} /> : null}

            {ready && searchOpen ? (
              <SearchRow
                id={searchId}
                value={search}
                onChange={changeSearch}
                onClose={() => {
                  closeSearch();
                  searchToggleRef.current?.focus();
                }}
              />
            ) : null}

            {hasMenu ? <CategoryBand categories={categories} withPopular={withPopular} activeId={view.tabId ?? undefined} onSelect={selectTab} onHeight={setBandHeight} /> : null}

            {hasMenu ? (
              <div ref={contentRef} className="scroll-mt-[var(--band-h)] pt-6">
                <h2 id={titleId} data-testid="section-title" className={`${PAGE_X} m-0 break-words text-center text-m3-headline-small text-[color:var(--menu-ink)]`}>
                  {title}
                </h2>
                {showTabs ? (
                  <div className={`${PAGE_X} mt-3`}>
                    <DietTabs
                      kinds={kinds}
                      selected={diets}
                      onToggle={toggleDiet}
                      onClear={clearDiets}
                    />
                  </div>
                ) : null}
              </div>
            ) : null}

            {load.kind === 'loading' ? <FoodLoader fullScreen={false} text={t('common.loading')} /> : null}

            {load.kind === 'error' ? (
              <section className={`${PAGE_X} flex flex-col items-start gap-3 py-6`} data-testid="menu-error">
                <h2 className="m-0 text-m3-title-large">{t('menu.loadError')}</h2>
                <MenuButton onClick={retry}>{t('common.retry')}</MenuButton>
              </section>
            ) : null}

            {ready && categories.length === 0 ? (
              <section className={`${PAGE_X} flex flex-col items-start gap-2 py-6`} data-testid="menu-empty">
                <h2 className="m-0 text-m3-title-large">{t('guestPortal.emptyTitle')}</h2>
                <p className="m-0 max-w-sm text-m3-body-large text-[color:var(--menu-ink-muted)]">{t('guestPortal.emptyBody')}</p>
              </section>
            ) : null}

            {hasMenu && view.items.length === 0 ? (
              <section className={`${PAGE_X} flex flex-col items-center gap-3 py-8 text-center`} data-testid="no-results">
                <h2 className="m-0 text-m3-title-large">{t('menu.noResults')}</h2>
                <MenuButton onClick={clearFilters}>{t('menu.clearFilters')}</MenuButton>
              </section>
            ) : null}

            {hasMenu && view.items.length > 0 ? (
              <div className={showTabs ? 'mt-3' : 'mt-4'}>
                <DishSection items={view.items} labelledBy={titleId} categoryIcon={iconOf} onOpen={openSheet} quietPopular={view.kind === 'popular'} />
              </div>
            ) : null}

            {hasMenu && showsLibraryNote([view]) ? (
              <p className={`${PAGE_X} m-0 mt-8 text-m3-body-small text-[color:var(--menu-ink-muted)]`} data-testid="library-note">
                {t('guestMenuV2.libraryNote')}
              </p>
            ) : null}

            {hasMenu && review.available ? <ReviewCard review={review} /> : null}
          </main>

          {/* Wide screens: the order is docked beside the menu instead of a bar over it (the bar hides from 1200 px). */}
          {ordering ? (
            <aside aria-label={t('menu.summary')} className="hidden m3-large:block" data-testid="order-panel">
              <div className="sticky top-6 flex flex-col gap-4 rounded-m3-xl bg-[var(--menu-ground-raised)] p-5 text-[color:var(--menu-ink)]">
                <h2 className="m-0 text-m3-title-large">{t('menu.summary')}</h2>
                {cart.lines.length === 0 ? (
                  <p className="m-0 text-m3-body-medium text-[color:var(--menu-ink-muted)]">{t('cart.emptyBody')}</p>
                ) : (
                  <>
                    <CartLines lines={cart.lines} onSetQuantity={cart.setQuantity} />
                    <PriceBreakdown totals={pricing.totals} offer={pricing.applied} className="border-t border-outline-variant pt-4" />
                    <EntButton component={Link} href={cartHref} size="medium" fullWidth data-testid="panel-checkout" sx={{ height: 'auto', minHeight: (theme: any) => theme.spacing(14) }}>
                      {t('menu.checkout')} · {currency(pricing.totals.total)}
                    </EntButton>
                  </>
                )}
              </div>
            </aside>
          ) : null}
        </div>
      </div>

      {ordering ? <StickyCartBar href={cartHref} count={cart.count} total={pricing.totals.total} /> : null}

      <ReviewSheet review={review} restaurantName={restaurant.name} />

      <DishSheet
        item={sheetItem}
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        categoryIcon={sheetItem ? iconOf(sheetItem) : categoryIconOf({})}
        orderingEnabled={ordering}
        onAdd={(item, choiceIds, quantity) => {
          if (!ordering) return false;
          const added = cart.add(item, choiceIds, quantity);
          if (added) setSheetOpen(false);
          return added;
        }}
      />
    </div>
  );
}
