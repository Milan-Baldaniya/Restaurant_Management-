'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { EntButton, EntIcon, EntSegmentedButtons, EntTextField } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { formatMobile, isValidMobile, normaliseMobile, readGuest, rememberOrder, saveGuest } from '@/lib/guest-session';
import { computeTotals, discountFor } from '@/lib/pricing';
import { getServices, type Offer, type PaymentMethod, type PlaceOrderResult } from '@/lib/services';
import { useCart } from '@/store/cart.store';
import { CartLines } from '@/components/restaurant/CartLines';
import { PriceBreakdown } from '@/components/restaurant/PriceBreakdown';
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

type PromoNote = { kind: 'invalid' } | { kind: 'min'; amount: number } | null;

export function CartPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const entry = useOrderingEntry({ requireDetails: true });
  const { t, currency } = useLocale();
  const cart = useCart();

  const service = getServices(slug);
  const caps = service.capabilities;
  const [offers, setOffers] = React.useState<Offer[]>([]);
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

  const restaurantId = entry?.restaurant.id;
  React.useEffect(() => {
    if (!restaurantId || !caps.promoCodes) return;
    void service.menu.getOffers(restaurantId).then(setOffers);
  }, [restaurantId, caps.promoCodes, service]);

  React.useEffect(() => {
    const guest = readGuest();
    if (guest) {
      setName(guest.name);
      setMobile(guest.mobile);
    }
  }, []);

  if (!entry || !cart.hydrated) return <PortalSplash />;
  const { restaurant, table } = entry;
  const offer = offers.find((o) => o.code === cart.promoCode) ?? null;
  const totals = computeTotals(cart.lines, restaurant.taxRateBps, offer);
  const belowMinimum = offer !== null && discountFor(offer, totals.subtotal) === 0;
  const menuHref = `/r/${slug}/menu`;

  const applyPromo = () => {
    const found = offers.find((o) => o.code.toLowerCase() === promoInput.trim().toLowerCase());
    if (!found) return setPromoNote({ kind: 'invalid' });
    cart.setPromoCode(found.code);
    setPromoInput('');
    setPromoNote(totals.subtotal < found.minSubtotal ? { kind: 'min', amount: found.minSubtotal - totals.subtotal } : null);
  };

  const placeOrder = async () => {
    if (placing) return;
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
      offer,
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

  if (cart.lines.length === 0) {
    return (
      <OrderingShell entry={entry}>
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
                  <div className="flex items-center justify-between gap-2 rounded-m3-md bg-tertiary-container px-4 py-2 text-on-tertiary-container" data-testid="promo-applied">
                    <span className="flex items-center gap-2 text-m3-label-large font-medium">
                      <EntIcon name="sell" size={20} />
                      {t('cart.promoApplied', { code: cart.promoCode })}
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
                {belowMinimum && offer ? (
                  <p className="m-0 text-m3-body-medium text-on-surface-variant" data-testid="promo-min">{t('cart.promoMin', { amount: currency(offer.minSubtotal - totals.subtotal) })}</p>
                ) : null}
              </div>
            ) : null}

            <PriceBreakdown totals={totals} />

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
