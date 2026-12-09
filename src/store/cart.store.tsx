'use client';

import * as React from 'react';
import type { MenuItem, Offer, OrderLine } from '@/lib/services/types';
import { addLine, hydrateLines, lastLineOfDish, lineQuantity, quantityOfDish, reResolveLines, setLineQuantity, type RemovedLine } from '@/lib/ordering/cart-lines';
import { priceCart, type CartPricing } from '@/lib/ordering/cart-pricing';

// One cart per restaurant. The old store was global with a single "cart" key, so a guest who scanned two restaurants'
// QR codes in one tab shared one basket across both. Keys are `rm:v1:cart:<slug>`, and the provider lives in the
// restaurant's own layout.
//
// A line is one dish with one set of choices (a size, extras): its id is `itemId`, the dish id for a dish without options and
// `${dishId}:${choice ids}` with them, so a Half and a Full of the same dish are two lines. The rules are plain functions in
// src/lib/ordering/cart-lines.ts (unit tested); this file only holds them in React state and in session storage.

interface CartState {
  lines: OrderLine[];
  instructions: string;
  promoCode: string | null;
}

const EMPTY: CartState = { lines: [], instructions: '', promoCode: null };

interface CartContextValue extends CartState {
  /** False until the saved cart has been read, so a page can avoid showing "empty" for a moment before it is not. */
  hydrated: boolean;
  /** Dishes in the order (a quantity counts once per unit, over all lines). */
  count: number;
  /** How many of a DISH are in the order, over all its lines (a Half and a Full count together). */
  quantityOf: (menuItemId: string) => number;
  /** The quantity of one LINE. */
  lineQuantity: (lineId: string) => number;
  /** The last line of a dish in the order, or undefined. */
  lastLineOf: (menuItemId: string) => OrderLine | undefined;
  /**
   * Adds `quantity` (1 when left out, at most 99 on a line) of `item` with these choices. False (and nothing is added) when the choices do not resolve (a required
   * group empty, a sold-out choice) or `quantity` is below 1.
   */
  add: (item: MenuItem, choiceIds?: readonly string[], quantity?: number) => boolean;
  /** Sets the quantity of one line (`itemId`); zero removes it. */
  setQuantity: (lineId: string, quantity: number) => void;
  /** Checks every line against a fresh menu: lines that no longer resolve are removed and returned, the others are refreshed to the current name and price. */
  reconcile: (menuItems: readonly MenuItem[]) => RemovedLine[];
  setInstructions: (text: string) => void;
  setPromoCode: (code: string | null) => void;
  clear: () => void;
}

const CartContext = React.createContext<CartContextValue | null>(null);

const keyFor = (slug: string) => `rm:v1:cart:${slug}`;

function read(slug: string): CartState {
  try {
    const raw = window.sessionStorage.getItem(keyFor(slug));
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<CartState>;
    return {
      // A cart saved before options existed has lines without `options` and `menuItemId`: they load as a dish without choices.
      lines: hydrateLines(parsed.lines),
      instructions: typeof parsed.instructions === 'string' ? parsed.instructions : '',
      promoCode: typeof parsed.promoCode === 'string' ? parsed.promoCode : null,
    };
  } catch {
    return EMPTY;
  }
}

export function CartProvider({ slug, children }: { slug: string; children: React.ReactNode }) {
  const [state, setState] = React.useState<CartState>(EMPTY);
  const [hydrated, setHydrated] = React.useState(false);
  // The latest lines, for the few callbacks that must answer at once (add reports whether it worked; reconcile reports what it removed).
  const linesRef = React.useRef<OrderLine[]>(state.lines);
  linesRef.current = state.lines;

  // The server and the first client render are both empty; the saved cart is applied after mount.
  React.useEffect(() => {
    setState(read(slug));
    setHydrated(true);
  }, [slug]);

  React.useEffect(() => {
    if (!hydrated) return;
    try {
      window.sessionStorage.setItem(keyFor(slug), JSON.stringify(state));
    } catch {
      /* blocked storage: the cart lasts for this page view */
    }
  }, [slug, state, hydrated]);

  const add = React.useCallback((item: MenuItem, choiceIds: readonly string[] = [], quantity = 1) => {
    if (!addLine(linesRef.current, item, choiceIds, quantity)) return false;
    setState((s) => {
      const lines = addLine(s.lines, item, choiceIds, quantity);
      return lines ? { ...s, lines } : s;
    });
    return true;
  }, []);

  const setQuantity = React.useCallback((lineId: string, quantity: number) => {
    setState((s) => ({ ...s, lines: setLineQuantity(s.lines, lineId, quantity) }));
  }, []);

  const reconcile = React.useCallback((menuItems: readonly MenuItem[]) => {
    const { removed, changed } = reResolveLines(linesRef.current, menuItems);
    if (changed) setState((s) => ({ ...s, lines: reResolveLines(s.lines, menuItems).lines }));
    return removed;
  }, []);

  const setInstructions = React.useCallback((instructions: string) => setState((s) => ({ ...s, instructions })), []);
  const setPromoCode = React.useCallback((promoCode: string | null) => setState((s) => ({ ...s, promoCode })), []);
  const clear = React.useCallback(() => setState(EMPTY), []);

  const value = React.useMemo<CartContextValue>(
    () => ({
      ...state,
      hydrated,
      count: state.lines.reduce((n, l) => n + l.quantity, 0),
      quantityOf: (menuItemId) => quantityOfDish(state.lines, menuItemId),
      lineQuantity: (lineId) => lineQuantity(state.lines, lineId),
      lastLineOf: (menuItemId) => lastLineOfDish(state.lines, menuItemId),
      add,
      setQuantity,
      reconcile,
      setInstructions,
      setPromoCode,
      clear,
    }),
    [state, hydrated, add, setQuantity, reconcile, setInstructions, setPromoCode, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = React.useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside the restaurant layout (<CartProvider slug>)');
  return ctx;
}

/**
 * The bill of the cart as the server will charge it: the lines and the code the guest typed, with the restaurant's live offers (the ones that apply by
 * themselves, and the typed one) priced by `priceBasket`. `offers` is what `getOffers` returned; pass a stable array. The order the guest places carries
 * `pricing.typed` (the typed offer) and never an automatic one.
 */
export function useCartPricing(taxRateBps: number, offers: readonly Offer[]): CartPricing {
  const { lines, promoCode } = useCart();
  return React.useMemo(() => priceCart(lines, taxRateBps, offers, promoCode), [lines, taxRateBps, offers, promoCode]);
}
