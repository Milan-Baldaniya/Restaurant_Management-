'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { EntButton, EntChip, EntSearch, useWindowSizeClass } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import { computeTotals } from '@/lib/pricing';
import { readGuest, type GuestEntry } from '@/lib/guest-session';
import { guestDetailsRequired, type Dietary, type MenuItem } from '@/lib/services';
import { useCart } from '@/store/cart.store';
import { CallWaiterControl } from '@/components/restaurant/CallWaiterControl';
import { CartLines } from '@/components/restaurant/CartLines';
import { MenuDishRow } from '@/components/restaurant/MenuDishRow';
import { MenuItemCard } from '@/components/restaurant/MenuItemCard';
import { MenuSection } from '@/components/restaurant/MenuSection';
import { PriceBreakdown } from '@/components/restaurant/PriceBreakdown';
import { AddButton, QuantityStepper } from '@/components/restaurant/QuantityStepper';
import { StickyCartBar } from '@/components/restaurant/StickyCartBar';
import { FoodLoader } from '@/components/ui/FoodLoader';
import { MenuOnlyPage } from './MenuOnlyPage';
import { OrderingShell, TableBadge } from './OrderingShell';
import { PortalSplash } from './PortalSplash';
import { useGuestEntry } from './useGuestEntry';
import { useMenuBrowse } from './useMenuBrowse';

const DIETS: { value: Dietary; key: 'menu.vegShort' | 'menu.nonVegShort' | 'menu.eggShort'; icon: string }[] = [
  { value: 'veg', key: 'menu.vegShort', icon: 'eco' },
  { value: 'non_veg', key: 'menu.nonVegShort', icon: 'kebab_dining' },
  { value: 'egg', key: 'menu.eggShort', icon: 'egg_alt' },
];

const px44 = (theme: any) => theme.spacing(11);
/** The category bar sticks under the 64px header; a section counts as current once it passes both. */
const STICKY_OFFSET = 140;

/**
 * The menu behind a table's QR code. A restaurant on the Free plan (`features.ordering` false) gets the menu and nothing else:
 * its own page, with no table, cart, orders or waiter call. Every other restaurant gets the menu a guest orders from.
 */
export function MenuPage() {
  const entry = useGuestEntry();
  if (!entry) return <PortalSplash />;
  return entry.restaurant.features?.ordering === false ? <MenuOnlyPage entry={entry} /> : <OrderingMenu entry={entry} />;
}

function OrderingMenu({ entry }: { entry: GuestEntry }) {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { t, locale, currency } = useLocale();
  const cart = useCart();
  const sizeClass = useWindowSizeClass();
  const { restaurant, table } = entry;

  // Where the backend still identifies a guest by mobile number, they leave their details before the menu.
  const needsDetails = guestDetailsRequired(slug) && !readGuest();
  React.useEffect(() => {
    if (needsDetails) router.replace(`/r/${slug}/customer`);
  }, [needsDetails, router, slug]);

  const { load, retry, categories, offers, visible, popular, filtering, search, setSearch, diets, toggleDiet, clearFilters, activeId, goToCategory } = useMenuBrowse(slug, restaurant.id, STICKY_OFFSET);

  // The header only has room for the table badge and waiter button from 840px; below that they sit at the top of the menu.
  const compact = sizeClass === 'compact' || sizeClass === 'medium';
  const offer = offers.find((o) => o.code === cart.promoCode) ?? null;
  const totals = computeTotals(cart.lines, restaurant.taxRateBps, offer);
  const cartHref = `/r/${slug}/cart`;

  const idContext = (
    <>
      <TableBadge table={table} />
      <CallWaiterControl restaurant={restaurant} table={table} />
    </>
  );

  const card = (item: MenuItem, prefix = 'dish') => (
    <MenuItemCard
      key={`${prefix}-${item.id}`}
      item={item}
      testIdPrefix={prefix}
      quantity={cart.quantityOf(item.id)}
      onAdd={() => cart.add(item)}
      onSetQuantity={(q) => cart.setQuantity(item.id, q)}
    />
  );

  // A dish in the list: the same row as the menu-only page, with what a guest can do with it at the end of the price line.
  const row = (item: MenuItem) => {
    const name = resolveLocalizedText(item.name, locale);
    const quantity = cart.quantityOf(item.id);
    return (
      <MenuDishRow
        item={item}
        action={
          !item.isAvailable ? null : quantity > 0 ? (
            <QuantityStepper name={name} quantity={quantity} onChange={(q) => cart.setQuantity(item.id, q)} />
          ) : (
            <AddButton name={name} onAdd={() => cart.add(item)} />
          )
        }
      />
    );
  };

  return (
    <OrderingShell entry={entry} headerExtra={idContext} reserveBottom={cart.count > 0}>
      <div className="grid gap-6 m3-large:grid-cols-[minmax(0,1fr)_22rem] m3-large:gap-8">
        <div className="flex min-w-0 flex-col gap-4">
          {compact ? <div className="flex flex-wrap items-center gap-3">{idContext}</div> : null}

          {offers.length > 0 ? (
            <ul className="m-0 flex list-none flex-col gap-2 p-0" data-testid="offers">
              {offers.map((o) => (
                <li key={o.code} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-m3-md bg-tertiary-container px-4 py-3 text-on-tertiary-container">
                  <span className="text-m3-title-small font-medium">{resolveLocalizedText(o.title, locale)}</span>
                  <span className="text-m3-body-medium">{resolveLocalizedText(o.description, locale)}</span>
                  <span className="ml-auto rounded-m3-sm border border-current px-2 py-0.5 font-mono text-m3-label-large">{t('menu.offerCode', { code: o.code })}</span>
                </li>
              ))}
            </ul>
          ) : null}

          <div className="flex flex-col gap-3">
            <EntSearch label={t('menu.searchLabel')} value={search} onChange={(e: any) => setSearch(e.target.value)} onClear={() => setSearch('')} width="100%" />
            <div role="group" aria-label={t('menu.dietFilter')} className="flex flex-wrap gap-2" data-testid="diet-filters">
              {DIETS.map((d) => (
                <EntChip
                  key={d.value}
                  type="filter"
                  label={t(d.key)}
                  icon={d.icon}
                  selected={diets.has(d.value)}
                  onClick={() => toggleDiet(d.value)}
                  data-testid={`diet-${d.value}`}
                  sx={{ minHeight: px44, height: px44 }}
                />
              ))}
            </div>
          </div>

          {load.kind === 'ready' && visible.length > 0 ? (
            <nav aria-label={t('menu.categories')} className="sticky top-16 z-sticky -mx-4 bg-surface px-4 py-2 m3-medium:-mx-6 m3-medium:px-6" data-testid="category-nav">
              <div className="no-scrollbar relative flex gap-2 overflow-x-auto">
                {visible.map((c) => {
                  const active = c.id === activeId;
                  return (
                    <span key={c.id} data-category-active={active ? 'true' : undefined} className="shrink-0">
                      <EntChip
                        type="filter"
                        label={resolveLocalizedText(c.name, locale)}
                        selected={active}
                        aria-current={active ? 'true' : undefined}
                        data-testid={`category-${c.id}`}
                        sx={{ minHeight: px44, height: px44 }}
                        onClick={() => goToCategory(c.id)}
                      />
                    </span>
                  );
                })}
              </div>
            </nav>
          ) : null}

          {load.kind === 'loading' ? <FoodLoader fullScreen={false} text={t('common.loading')} /> : null}

          {load.kind === 'error' ? (
            <section className="flex flex-col items-start gap-3 py-6" data-testid="menu-error">
              <h2 className="m-0 text-m3-title-large">{t('menu.loadError')}</h2>
              <EntButton icon="refresh" onClick={retry} sx={{ minHeight: px44 }}>{t('common.retry')}</EntButton>
            </section>
          ) : null}

          {load.kind === 'ready' && categories.length === 0 ? <p className="m-0 py-6 text-m3-body-large text-on-surface-variant">{t('menu.empty')}</p> : null}

          {load.kind === 'ready' && categories.length > 0 && visible.length === 0 ? (
            <section className="flex flex-col items-start gap-3 py-6" data-testid="no-results">
              <h2 className="m-0 text-m3-title-large">{t('menu.noResults')}</h2>
              <EntButton variant="tonal" onClick={clearFilters} sx={{ minHeight: px44 }}>{t('menu.clearFilters')}</EntButton>
            </section>
          ) : null}

          {load.kind === 'ready' && !filtering && popular.length >= 2 ? (
            <section aria-labelledby="popular-title" data-testid="popular">
              <h2 id="popular-title" className="mb-3 mt-0 text-m3-title-large">{t('menu.popular')}</h2>
              <ul className="no-scrollbar relative m-0 flex list-none snap-x snap-mandatory gap-3 overflow-x-auto p-0 pb-1">
                {popular.map((item) => (
                  <li key={item.id} className="w-72 shrink-0 snap-start">{card(item, 'popular')}</li>
                ))}
              </ul>
            </section>
          ) : null}

          {visible.map((c) => (
            <MenuSection key={c.id} id={c.id} title={resolveLocalizedText(c.name, locale)} count={c.items.length} className="scroll-mt-32">
              <ul className="m-0 grid list-none grid-cols-1 p-0 m3-xlarge:grid-cols-2 m3-xlarge:[&>li:nth-child(odd)]:border-e m3-xlarge:[&>li:nth-child(odd)]:border-outline-variant">
                {c.items.map((item) => (
                  <li key={item.id} className="min-w-0 border-t border-outline-variant">
                    {row(item)}
                  </li>
                ))}
              </ul>
            </MenuSection>
          ))}
        </div>

        {/* Wide screens: the order is docked beside the menu instead of a bar over it. */}
        <aside aria-label={t('menu.summary')} className="hidden m3-large:block" data-testid="order-panel">
          <div className="sticky top-24 flex flex-col gap-4 rounded-m3-xl bg-surface-container p-5">
            <h2 className="m-0 text-m3-title-large">{t('menu.summary')}</h2>
            {cart.lines.length === 0 ? (
              <p className="m-0 text-m3-body-medium text-on-surface-variant">{t('cart.emptyBody')}</p>
            ) : (
              <>
                <CartLines lines={cart.lines} onSetQuantity={cart.setQuantity} />
                <PriceBreakdown totals={totals} className="border-t border-outline-variant pt-4" />
                <EntButton component={Link} href={cartHref} size="medium" fullWidth data-testid="panel-checkout" sx={{ height: 'auto', minHeight: (theme: any) => theme.spacing(14) }}>
                    {t('menu.checkout')} · {currency(totals.total)}
                  </EntButton>
              </>
            )}
          </div>
        </aside>
      </div>

      <StickyCartBar href={cartHref} count={cart.count} total={totals.total} />
    </OrderingShell>
  );
}
