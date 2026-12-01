'use client';

import * as React from 'react';
import type { MenuItem, OrderLine } from '@/lib/services/types';

// One cart per restaurant. The old store was global with a single "cart" key, so a guest who scanned two restaurants'
// QR codes in one tab shared one basket across both. Keys are `rm:v1:cart:<slug>`, and the provider lives in the
// restaurant's own layout.

interface CartState {
  lines: OrderLine[];
  instructions: string;
  promoCode: string | null;
}

const EMPTY: CartState = { lines: [], instructions: '', promoCode: null };

interface CartContextValue extends CartState {
  /** False until the saved cart has been read, so a page can avoid showing "empty" for a moment before it is not. */
  hydrated: boolean;
  count: number;
  quantityOf: (itemId: string) => number;
  add: (item: MenuItem) => void;
  setQuantity: (itemId: string, quantity: number) => void;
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
      lines: Array.isArray(parsed.lines) ? parsed.lines.filter((l) => l && l.quantity > 0) : [],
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

  const add = React.useCallback((item: MenuItem) => {
    setState((s) => {
      const existing = s.lines.find((l) => l.itemId === item.id);
      if (existing) return { ...s, lines: s.lines.map((l) => (l.itemId === item.id ? { ...l, quantity: l.quantity + 1 } : l)) };
      const line: OrderLine = { itemId: item.id, name: item.name, price: item.price, quantity: 1, dietary: item.dietary, imageUrl: item.imageUrl };
      return { ...s, lines: [...s.lines, line] };
    });
  }, []);

  const setQuantity = React.useCallback((itemId: string, quantity: number) => {
    setState((s) => ({
      ...s,
      lines: quantity <= 0 ? s.lines.filter((l) => l.itemId !== itemId) : s.lines.map((l) => (l.itemId === itemId ? { ...l, quantity } : l)),
    }));
  }, []);

  const setInstructions = React.useCallback((instructions: string) => setState((s) => ({ ...s, instructions })), []);
  const setPromoCode = React.useCallback((promoCode: string | null) => setState((s) => ({ ...s, promoCode })), []);
  const clear = React.useCallback(() => setState(EMPTY), []);

  const value = React.useMemo<CartContextValue>(
    () => ({
      ...state,
      hydrated,
      count: state.lines.reduce((n, l) => n + l.quantity, 0),
      quantityOf: (itemId) => state.lines.find((l) => l.itemId === itemId)?.quantity ?? 0,
      add,
      setQuantity,
      setInstructions,
      setPromoCode,
      clear,
    }),
    [state, hydrated, add, setQuantity, setInstructions, setPromoCode, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = React.useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside the restaurant layout (<CartProvider slug>)');
  return ctx;
}
