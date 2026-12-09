'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { EntButton, EntSearch } from '@/design-system/ent';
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
import type { CardOrdering } from './DishCard';
import { DishSection } from './DishSection';
import { DishSheet } from './DishSheet';
import { DietTabs } from './DietTabs';
import { OfferLine } from './OfferLine';
import { TopBar } from './TopBar';
import { canQuickAdd, dietKinds, quickAddChoices, sectionStarts, showsDietTabs, showsLibraryNote, showsPopular } from './menu-model';

const px44 = (theme: any) => theme.spacing(11);
/** The band's height before it has been measured: 8 + 8 of padding, a 56 px circle, 4 and two lines of label, 8 + 8. */
const BAND_HEIGHT = 124;

/**
 * The new guest menu (docs/menu/guest-v2-spec.md), for a restaurant that takes orders and for a Free one that only shows its menu (`entry.restaurant.features.ordering`
 * false: no waiter, orders, "+", pill, cart or sheet buttons, and the sheet is read-only). It draws the same data through the same logic as the current menu: `useMenuBrowse`
 * (loading, search, diet filter, the category that is under the band), the cart store, offers, `isOrderable`. Only the drawing is new.
 *
 * Top to bottom: the top bar, the offer line, search, the sticky category band, the diet tabs, then a section per category (and Popular first). A dish opens its sheet from its
 * card; the round "+" adds at once when the dish has no required choice and is not a combo, and otherwise opens the sheet too.
 */
export function GuestMenuV2({ entry }: { entry: GuestEntry }) {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { t, locale, currency } = useLocale();
  const cart = useCart();
  const { restaurant } = entry;
  const ordering = restaurant.features?.ordering !== false;
  useRestaurantTheming(restaurant);

  // Where the backend still identifies a guest by mobile number, they leave their details before the menu (only a menu that takes orders asks).
  const needsDetails = ordering && guestDetailsRequired(slug) && !readGuest();
  React.useEffect(() => {
    if (needsDetails) router.replace(`/r/${slug}/customer`);
  }, [needsDetails, router, slug]);

  const [bandHeight, setBandHeight] = React.useState(BAND_HEIGHT);
  const browse = useMenuBrowse(slug, restaurant.id, bandHeight);
  const { load, categories, offers, visible, popular, filtering, search, setSearch, diets, toggleDiet, clearDiets, clearFilters, activeId, goToCategory, retry } = browse;
  const pricing = useCartPricing(restaurant.taxRateBps, offers);
  const cartHref = `/r/${slug}/cart`;

  // The sheet and the dish in it: the dish stays set after the sheet closes so the sheet can fade away with its content; only `sheetOpen` says whether it shows.
  const [sheetItem, setSheetItem] = React.useState<MenuItem | null>(null);
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const openSheet = React.useCallback((item: MenuItem) => {
    setSheetItem(item);
    setSheetOpen(true);
  }, []);

  const addDish = (item: MenuItem) => {
    // A dish with no required choice goes in as it comes; a refusal (it changed under the guest) sends them to the sheet like every other dish.
    if (canQuickAdd(item) && cart.add(item, quickAddChoices(item))) return;
    openSheet(item);
  };
  // The pill shows the total over all the dish's lines (a Half and a Full). Its plus adds another the same way the "+" does; its minus takes one off the dish's last line,
  // and the guest manages the individual lines in the order itself.
  const changeDish = (item: MenuItem, quantity: number) => {
    if (quantity > cart.quantityOf(item.id)) return addDish(item);
    const last = cart.lastLineOf(item.id);
    if (last) cart.setQuantity(last.itemId, last.quantity - 1);
  };
  const cardOrdering: CardOrdering | null = ordering ? { quantityOf: cart.quantityOf, add: addDish, change: changeDish } : null;

  const iconById = React.useMemo(() => new Map(categories.map((c) => [c.id, categoryIconOf(c)] as const)), [categories]);
  const iconOf = (item: MenuItem) => iconById.get(item.categoryId) ?? categoryIconOf({});
  const kinds = React.useMemo(() => dietKinds(categories), [categories]);

  const ready = load.kind === 'ready';
  const popularShown = ready && showsPopular(popular.length, filtering);
  const starts = sectionStarts([popularShown ? popular.length : 0, ...visible.map((c) => c.items.length)]);
  const widthClass = `mx-auto w-full max-w-[1100px] ${ordering ? 'm3-large:max-w-[1484px]' : ''}`;

  return (
    <div
      className="flex min-h-dvh flex-col bg-surface text-on-surface"
      data-testid="menu-v2"
      style={{ '--band-h': `${bandHeight}px` } as React.CSSProperties}
    >
      <a
        href="#main"
        className="absolute left-4 top-2 z-snackbar -translate-y-20 rounded-m3-sm bg-inverse-surface px-4 py-3 text-m3-label-large text-inverse-on-surface focus:translate-y-0"
      >
        {t('common.skipToContent')}
      </a>

      <TopBar entry={entry} ordering={ordering} widthClass={widthClass} />

      <main id="main" className={`${widthClass} flex-1 px-4 pt-2 m3-medium:px-6 ${ordering && cart.count > 0 ? 'pb-28' : 'pb-12'}`}>
        {/* The order panel is only beside the menu of a restaurant that takes orders: a Free menu is one column, the whole width of the page. */}
        <div className={`grid gap-6 ${ordering ? 'm3-large:grid-cols-[minmax(0,1100px)_22rem] m3-large:gap-8' : ''}`}>
          <div className="flex min-w-0 flex-col gap-4">
            {/* The offer line, search, band and tabs arrive together with the dishes (the loader stands in until then), so nothing already on the screen is pushed down. */}
            {ready ? <OfferLine offers={offers} categories={categories} ordering={ordering} /> : null}

            {ready ? (
              <EntSearch
                label={t('menu.searchLabel')}
                value={search}
                onChange={(e: any) => setSearch(e.target.value)}
                onClear={() => setSearch('')}
                width="100%"
                // The bar is 44 px here (the component's own is 56): its first child is the bar, the one the field and the clear button sit in.
                sx={{ '& .MuiAutocomplete-root > div:first-of-type': { height: px44 } }}
              />
            ) : null}

            {ready && visible.length > 0 ? <CategoryBand categories={visible} activeId={activeId} onSelect={goToCategory} onHeight={setBandHeight} /> : null}

            {ready && showsDietTabs(kinds) ? <DietTabs kinds={kinds} selected={diets} onToggle={toggleDiet} onClear={clearDiets} /> : null}

            {load.kind === 'loading' ? <FoodLoader fullScreen={false} text={t('common.loading')} /> : null}

            {load.kind === 'error' ? (
              <section className="flex flex-col items-start gap-3 py-6" data-testid="menu-error">
                <h2 className="m-0 text-m3-title-large">{t('menu.loadError')}</h2>
                <EntButton icon="refresh" onClick={retry} sx={{ minHeight: px44 }}>
                  {t('common.retry')}
                </EntButton>
              </section>
            ) : null}

            {ready && categories.length === 0 ? (
              <section className="flex flex-col items-start gap-2 py-6" data-testid="menu-empty">
                <h2 className="m-0 text-m3-title-large">{t('guestPortal.emptyTitle')}</h2>
                <p className="m-0 max-w-sm text-m3-body-large text-on-surface-variant">{t('guestPortal.emptyBody')}</p>
              </section>
            ) : null}

            {ready && categories.length > 0 && visible.length === 0 ? (
              <section className="flex flex-col items-start gap-3 py-6" data-testid="no-results">
                <h2 className="m-0 text-m3-title-large">{t('menu.noResults')}</h2>
                <EntButton variant="tonal" onClick={clearFilters} sx={{ minHeight: px44 }}>
                  {t('menu.clearFilters')}
                </EntButton>
              </section>
            ) : null}

            {popularShown ? (
              <DishSection
                testId="popular"
                countTestId="popular-count"
                title={t('menu.popular')}
                items={popular}
                prefix="popular"
                firstIndex={starts[0]!}
                categoryIcon={iconOf}
                ordering={cardOrdering}
                onOpen={openSheet}
              />
            ) : null}

            {visible.map((category, index) => (
              <DishSection
                key={category.id}
                anchor={`cat-${category.id}`}
                testId={`category-section-${category.id}`}
                countTestId={`category-count-${category.id}`}
                title={resolveLocalizedText(category.name, locale)}
                items={category.items}
                prefix="dish"
                firstIndex={starts[index + 1]!}
                categoryIcon={() => categoryIconOf(category)}
                ordering={cardOrdering}
                onOpen={openSheet}
              />
            ))}

            {ready && showsLibraryNote(visible) ? (
              <p className="m-0 text-m3-body-small text-on-surface-variant" data-testid="library-note">
                {t('guestMenuV2.libraryNote')}
              </p>
            ) : null}
          </div>

          {/* Wide screens: the order is docked beside the menu instead of a bar over it (the bar hides from 1200 px). */}
          {ordering ? (
            <aside aria-label={t('menu.summary')} className="hidden m3-large:block" data-testid="order-panel">
              <div className="sticky top-6 flex flex-col gap-4 rounded-m3-xl bg-surface-container p-5">
                <h2 className="m-0 text-m3-title-large">{t('menu.summary')}</h2>
                {cart.lines.length === 0 ? (
                  <p className="m-0 text-m3-body-medium text-on-surface-variant">{t('cart.emptyBody')}</p>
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
      </main>

      {ordering ? <StickyCartBar href={cartHref} count={cart.count} total={pricing.totals.total} /> : null}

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
