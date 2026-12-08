'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { EntButton, EntIcon, EntSegmentedButtons, EntTextField } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import { optionsText } from '@/lib/menu/options-text';
import type { RemovedLine } from '@/lib/ordering/cart-lines';
import { formatMobile, isValidMobile, normaliseMobile, readGuest, rememberOrder, saveGuest } from '@/lib/guest-session';
import { pickNudge } from '@/lib/ordering/offer-text';
import { getServices, type MenuCategory, type Offer, type PaymentMethod, type PlaceOrderResult } from '@/lib/services';
import { useCart, useCartPricing } from '@/store/cart.store';
import { CartLines } from '@/components/restaurant/CartLines';
import { PriceBreakdown } from '@/components/restaurant/PriceBreakdown';
import { OfferNudge } from './OfferNudge';
import { OrderingShell, TableBadge } from './OrderingShell';
import { PortalSplash } from './PortalSplash';
import { useOrderingEntry } from './useOrderingEntry';

const px44 = (theme: any) => theme.spacing(11);
const px56 = (theme: any) => theme.spacing(14);
const newKey = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);

const FAILURE = {
  empty: 'cart.empty',
  unavailable: 'cart.errorUnavailable',
  network: 'cart.errorPlace',
  rejected: 'cart.errorRejected',
} as const satisfies Record<Extract<PlaceOrderResult, { ok: false }>['reason'], string>;

/** The code the guest typed names no offer (the other reasons a code does not work come from the bill itself, see `useCartPricing`). */
type PromoNote = { kind: 'invalid' } | null;

/**
 * What was taken off the order because the menu changed since the guest added it (the owner sold a choice out, added a required choice, removed the
 * dish): the dish, and why. It stays until the guest closes it, so it is never missed.
 */
function RemovedNotice({ removed, onDismiss }: { removed: RemovedLine[]; onDismiss: () => void }) {
  const { t, locale } = useLocale();
  return (
    <section role="status" data-testid="cart-changed" className="flex flex-col gap-2 rounded-m3-md bg-warning-container p-4 text-on-warning-container">
      <h2 className="m-0 text-m3-title-small font-medium">{t('guestPortal.cartUpdatedTitle')}</h2>
      <ul className="m-0 flex list-none flex-col gap-1 p-0 text-m3-body-medium">
        {removed.map(({ line, reason }) => {
          const choices = optionsText(line.options, locale);
          return (
            <li key={line.itemId} data-testid={`cart-changed-${line.itemId}`} className="break-words">
              <span className="font-medium">
                {resolveLocalizedText(line.name, locale)}
                {choices ? ` (${choices})` : ''}
              </span>{' '}
              {reason === 'changed' ? t('menu.options.changed') : t('guestPortal.removedUnavailable')}
            </li>
          );
        })}
      </ul>
      <EntButton variant="text" onClick={onDismiss} data-testid="cart-changed-close" sx={{ minHeight: px44, alignSelf: 'flex-start', color: 'inherit' }}>
        {t('menu.options.close')}
      </EntButton>
    </section>
  );
}

export function CartPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const entry = useOrderingEntry({ requireDetails: true });
  const { t, currency } = useLocale();
  const cart = useCart();

  const service = getServices(slug);
  const caps = service.capabilities;
  const [offers, setOffers] = React.useState<Offer[]>([]);
  // The live offers and the menu are loaded once the page is up; until then a saved code is not judged (it could be a good one).
  const [offersLoaded, setOffersLoaded] = React.useState(false);
  const [menu, setMenu] = React.useState<MenuCategory[]>([]);
  const [promoInput, setPromoInput] = React.useState('');
  const [promoNote, setPromoNote] = React.useState<PromoNote>(null);
  const [payment, setPayment] = React.useState<PaymentMethod>('cash');
  const [name, setName] = React.useState('');
  const [mobile, setMobile] = React.useState('');
  const [mobileError, setMobileError] = React.useState<string | undefined>();
  const [placing, setPlacing] = React.useState(false);
  const [failure, setFailure] = React.useState<keyof typeof FAILURE | null>(null);
  // One key per cart: a retry after a dropped connection must not create a second order.
  const idempotencyKey = React.useRef(newKey());
  const [removed, setRemoved] = React.useState<RemovedLine[]>([]);

  const restaurantId = entry?.restaurant.id;
  const { hydrated, reconcile } = cart;

  // The menu may have changed since a dish was added (a choice sold out, a required size added, the dish removed). Check every line against a fresh menu
  // once the saved cart is in: a line that no longer fits is taken out and the guest is told, the others are refreshed to today's name and price.
  // A menu that cannot be loaded changes nothing: the server checks the order again when it is placed.
  React.useEffect(() => {
    if (!restaurantId || !hydrated) return;
    let cancelled = false;
    service.menu
      .getMenu(restaurantId)
      .then((categories) => {
        if (cancelled) return;
        setMenu(categories);
        const gone = reconcile(categories.flatMap((c) => c.items));
        if (gone.length > 0) setRemoved((earlier) => [...earlier, ...gone]);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [restaurantId, hydrated, reconcile, service]);

  React.useEffect(() => {
    if (!restaurantId || !caps.promoCodes) return;
    let cancelled = false;
    service.menu
      .getOffers(restaurantId)
      .then((live) => {
        if (cancelled) return;
        setOffers(live);
        setOffersLoaded(true);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [restaurantId, caps.promoCodes, service]);

  // The bill as the server will charge it: the restaurant's automatic offers, plus the code the guest typed. The order carries the typed offer only.
  const pricing = useCartPricing(entry?.restaurant.taxRateBps ?? 0, offers);
  const nudge = React.useMemo(() => pickNudge(cart.lines, offers, cart.promoCode, menu), [cart.lines, offers, cart.promoCode, menu]);

  // A saved code whose offer has ended or been removed since: take it off and say so, instead of keeping a code that can no longer be used.
  const { setPromoCode } = cart;
  const codeIsGone = offersLoaded && pricing.typedUnknown;
  React.useEffect(() => {
    if (!codeIsGone) return;
    setPromoCode(null);
    setPromoNote({ kind: 'invalid' });
  }, [codeIsGone, setPromoCode]);

  React.useEffect(() => {
    const guest = readGuest();
    if (guest) {
      setName(guest.name);
      setMobile(guest.mobile);
    }
  }, []);

  if (!entry || !cart.hydrated) return <PortalSplash />;
  const { restaurant, table } = entry;
  const totals = pricing.totals;
  // A typed code that gives nothing on this order (below its minimum, not enough dishes yet) would make the server refuse the order, so it is not placed with it.
  const belowMinimum = pricing.typedRejected && pricing.typed !== null && totals.subtotal < pricing.typed.minSubtotal;
  const menuHref = `/r/${slug}/menu`;

  const applyPromo = () => {
    const found = offers.find((o) => o.code.toLowerCase() === promoInput.trim().toLowerCase());
    if (!found) return setPromoNote({ kind: 'invalid' });
    cart.setPromoCode(found.code);
    setPromoInput('');
    setPromoNote(null);
  };

  const placeOrder = async () => {
    if (placing || pricing.typedRejected) return;
    setFailure(null);

    let guest: { name: string; mobile: string } | null;
    if (caps.anonymousOrders) {
      if (mobile.trim() && !isValidMobile(mobile)) return setMobileError(t('customer.mobileInvalid'));
      setMobileError(undefined);
      guest = mobile.trim() ? { name: name.trim() || 'Guest', mobile: normaliseMobile(mobile) } : null;
    } else {
      const saved = readGuest();
      guest = saved ? { name: saved.name || 'Guest', mobile: saved.mobile } : null;
    }

    setPlacing(true);
    const result = await service.orders.placeOrder({
      restaurant,
      table,
      lines: cart.lines,
      instructions: caps.specialInstructions ? cart.instructions : '',
      // Only the code the guest typed travels with the order; an offer that applies by itself is chosen by the server.
      offer: pricing.typed,
      paymentMethod: payment,
      guest,
      idempotencyKey: idempotencyKey.current,
    });
    if (!result.ok) {
      setPlacing(false);
      return setFailure(result.reason);
    }

    rememberOrder(slug, { id: result.order.id, tableNumber: table?.number ?? null, placedAt: result.order.createdAt });
    if (guest) saveGuest(guest);
    cart.clear();
    router.push(`/r/${slug}/success?order=${encodeURIComponent(result.order.id)}`);
  };

  const backLink = (
    <EntButton component={Link} href={menuHref} variant="text" icon="arrow_back" data-testid="back-to-menu" sx={{ minHeight: px44, alignSelf: 'flex-start' }}>
        {t('cart.back')}
      </EntButton>
  );

  const notice = removed.length > 0 ? <RemovedNotice removed={removed} onDismiss={() => setRemoved([])} /> : null;

  if (cart.lines.length === 0) {
    return (
      <OrderingShell entry={entry}>
        {notice}
        <section className="flex max-w-xl flex-col items-start gap-4 py-8" data-testid="cart-empty">
          <h1 className="m-0 text-m3-headline-large m3-medium:text-m3-display-small">{t('cart.empty')}</h1>
          <p className="m-0 text-m3-body-large text-on-surface-variant">{t('cart.emptyBody')}</p>
          <EntButton component={Link} href={menuHref} size="medium" icon="menu_book" sx={{ height: 'auto', minHeight: px56 }}>{t('cart.browse')}</EntButton>
        </section>
      </OrderingShell>
    );
  }

  return (
    <OrderingShell entry={entry}>
      <div className="flex flex-col gap-4">
        {backLink}
        {notice}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="m-0 text-m3-headline-large m3-medium:text-m3-display-small">{t('cart.title')}</h1>
          <TableBadge table={table} />
        </div>

        <div className="grid items-start gap-6 m3-expanded:grid-cols-[minmax(0,1fr)_24rem] m3-expanded:gap-8">
          <div className="flex min-w-0 flex-col gap-6">
            <section className="rounded-m3-xl bg-surface-container-low p-4 m3-medium:p-6" aria-label={t('cart.title')}>
              <CartLines lines={cart.lines} onSetQuantity={cart.setQuantity} />
            </section>

            {caps.specialInstructions ? (
              <EntTextField
                name="instructions"
                label={t('cart.instructions')}
                supportingText={t('cart.instructionsHint')}
                value={cart.instructions}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => cart.setInstructions(e.target.value)}
                multiline
                rows={3}
                counterMax={250}
                slotProps={{ htmlInput: { maxLength: 250 } }}
              />
            ) : null}

            {caps.anonymousOrders ? (
              <fieldset className="m-0 flex min-w-0 flex-col gap-4 border-0 p-0">
                <legend className="mb-3 p-0 text-m3-title-medium">{t('cart.details')}</legend>
                <EntTextField name="name" label={t('customer.name')} value={name} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setName(e.target.value)} leadingIcon="person" autoComplete="name" />
                <EntTextField
                  name="mobile"
                  type="tel"
                  label={t('customer.mobile')}
                  value={mobile}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setMobile(e.target.value)}
                  leadingIcon="smartphone"
                  autoComplete="tel-national"
                  supportingText={mobile && !mobileError ? formatMobile(normaliseMobile(mobile)) : t('customer.mobileHint')}
                  error={!!mobileError}
                  errorText={mobileError}
                  slotProps={{ htmlInput: { inputMode: 'numeric' } }}
                />
              </fieldset>
            ) : null}

            <section className="flex flex-col gap-3">
              <h2 className="m-0 text-m3-title-medium">{t('cart.payment')}</h2>
              <EntSegmentedButtons
                label={t('cart.payment')}
                value={payment}
                onChange={(v: PaymentMethod) => setPayment(v)}
                segments={[
                  { value: 'cash', label: t('cart.cash') },
                  { value: 'upi', label: t('cart.upi') },
                ]}
                sx={{ alignSelf: 'flex-start', height: px44, '& .MuiToggleButton-root.MuiToggleButton-root': { height: px44, minWidth: (theme: any) => theme.spacing(24) } }}
              />
              <p className="m-0 text-m3-body-medium text-on-surface-variant">{t('cart.paymentNote')}</p>
            </section>
          </div>

          <aside aria-label={t('cart.total')} className="flex flex-col gap-4 rounded-m3-xl bg-surface-container p-5 m3-expanded:sticky m3-expanded:top-24" data-testid="cart-summary">
            {caps.promoCodes ? (
              <div className="flex flex-col gap-2">
                {cart.promoCode ? (
                  <div
                    className={`flex items-center justify-between gap-2 rounded-m3-md px-4 py-2 ${pricing.typedRejected ? 'bg-surface-container-high text-on-surface' : 'bg-tertiary-container text-on-tertiary-container'}`}
                    data-testid={pricing.typedRejected ? 'promo-rejected' : 'promo-applied'}
                  >
                    <span className="flex min-w-0 items-center gap-2 text-m3-label-large font-medium">
                      <EntIcon name="sell" size={20} />
                      <span className="min-w-0 break-words">{pricing.typedRejected ? t('menu.offerCode', { code: cart.promoCode }) : t('cart.promoApplied', { code: cart.promoCode })}</span>
                    </span>
                    <EntButton variant="text" onClick={() => { cart.setPromoCode(null); setPromoNote(null); }} sx={{ minHeight: px44, color: 'inherit' }}>
                      {t('cart.removePromo')}
                    </EntButton>
                  </div>
                ) : (
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <EntTextField
                        name="promo"
                        label={t('cart.promo')}
                        value={promoInput}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => { setPromoInput(e.target.value); setPromoNote(null); }}
                        error={promoNote?.kind === 'invalid'}
                        errorText={promoNote?.kind === 'invalid' ? t('cart.promoInvalid') : undefined}
                        slotProps={{ htmlInput: { autoCapitalize: 'characters', spellCheck: false } }}
                      />
                    </div>
                    <EntButton variant="tonal" onClick={applyPromo} disabled={!promoInput.trim()} sx={{ minHeight: px56 }}>{t('cart.apply')}</EntButton>
                  </div>
                )}
                {belowMinimum && pricing.typed ? (
                  <p role="status" className="m-0 text-m3-body-medium text-on-surface-variant" data-testid="promo-min">{t('cart.promoMin', { amount: currency(pricing.typed.minSubtotal - totals.subtotal) })}</p>
                ) : pricing.typedRejected ? (
                  <p role="status" className="m-0 text-m3-body-medium text-on-surface-variant" data-testid="promo-not-valid">{t('guestPortal.promoNotValid')}</p>
                ) : null}
                {pricing.typedOutranked ? (
                  <p role="status" className="m-0 text-m3-body-medium text-on-surface-variant" data-testid="promo-not-used">{t('guestPortal.promoNotUsed')}</p>
                ) : null}
              </div>
            ) : null}

            {/* A live region that is always there, so a screen reader hears the nudge appear when the guest adds a dish. */}
            <div role="status" className="empty:hidden">
              {nudge ? <OfferNudge nudge={nudge} /> : null}
            </div>

            <PriceBreakdown totals={totals} offer={pricing.applied} />

            {failure ? (
              <div role="alert" data-testid="place-error" className="flex items-start gap-3 rounded-m3-md bg-error-container p-4 text-on-error-container">
                <EntIcon name="error" size={24} className="mt-0.5" />
                <p className="m-0 text-m3-body-large">{t(FAILURE[failure])}</p>
              </div>
            ) : null}

            <EntButton
              size="medium"
              fullWidth
              icon="restaurant_menu"
              loading={placing}
              onClick={placeOrder}
              disabled={pricing.typedRejected}
              data-testid="place-order"
              sx={{ height: 'auto', minHeight: px56, whiteSpace: 'normal', textAlign: 'center' }}
            >
              {placing ? t('cart.placing') : `${t('cart.place')} · ${currency(totals.total)}`}
            </EntButton>
          </aside>
        </div>
      </div>
    </OrderingShell>
  );
}
