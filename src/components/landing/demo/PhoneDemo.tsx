'use client';

import * as React from 'react';
import { EntButton } from '@/design-system/ent';
import { LOCALES, LOCALE_META, LocaleScope, resolveLocalizedText, useLocale, type Locale } from '@/i18n';
import { AddButton, QuantityStepper } from '@/components/restaurant/QuantityStepper';
import { MenuDishRow } from '@/components/restaurant/MenuDishRow';
import { DEMO_RESTAURANT } from '@/lib/services/mock/demo-data';
import type { MenuItem } from '@/lib/services/types';
import { useHaptics } from '@/lib/useHaptics';
import { PhoneFrame } from '../visuals/PhoneFrame';
import { Coverflow } from '../visuals/Coverflow';
import styles from '../landing.module.css';
import { DEMO_DISHES } from './demoMenu';

export interface DemoOrderLine {
  id: string;
  quantity: number;
  name: MenuItem['name'];
}

interface ScreenProps {
  lang: Locale;
  setLang: (l: Locale) => void;
  activeId: string;
  setActiveId: (id: string) => void;
  quantities: Record<string, number>;
  setQuantity: (id: string, quantity: number) => void;
  onPlace: () => void;
  prev: string;
  next: string;
}

/** What is on the phone's glass. It reads the language of its own scope, not the page's. */
function PhoneScreen({ lang, setLang, activeId, setActiveId, quantities, setQuantity, onPlace, prev, next }: ScreenProps) {
  const { t, locale, currency } = useLocale();
  const dish = DEMO_DISHES.find((d) => d.id === activeId) ?? DEMO_DISHES[0];
  const name = resolveLocalizedText(dish.name, locale);
  const quantity = quantities[dish.id] ?? 0;
  const lines = DEMO_DISHES.filter((d) => (quantities[d.id] ?? 0) > 0);
  const total = lines.reduce((sum, d) => sum + d.price * quantities[d.id], 0);

  return (
    <div className="flex h-full flex-col" data-testid="phone-screen">
      <header className="flex flex-col gap-2 px-4 pb-1 pt-9">
        <div className="flex items-baseline justify-between gap-2">
          <p className="m-0 min-w-0 truncate text-m3-title-medium">{DEMO_RESTAURANT.name}</p>
          <p className="m-0 shrink-0 font-mono text-m3-label-large tabular-nums text-on-surface-variant">{t('ticket.table', { n: 5 })}</p>
        </div>
        <div role="group" aria-label={t('common.language')} className="grid grid-cols-3 rounded-m3-full bg-surface-container-high p-0.5" data-testid="phone-language">
          {LOCALES.map((l) => (
            <button
              key={l}
              type="button"
              lang={l}
              aria-pressed={l === lang}
              onClick={() => setLang(l)}
              data-testid={`phone-lang-${l}`}
              className={`${styles.langButton} min-h-12 rounded-m3-full border-0 px-2 text-m3-label-large ${l === lang ? 'bg-secondary-container text-on-secondary-container' : 'bg-transparent text-on-surface-variant'}`}
            >
              {LOCALE_META[l].short}
            </button>
          ))}
        </div>
      </header>

      <section aria-label={t('menu.popular')} className="pt-3">
        <p className="m-0 px-4 pb-1 text-m3-label-large text-on-surface-variant">{t('menu.popular')}</p>
        <Coverflow items={DEMO_DISHES} activeId={dish.id} onActive={setActiveId} label={t('menu.popular')} prevLabel={prev} nextLabel={next} />
      </section>

      {/* The dish in the middle of the row, as the real menu row, without its photo (the card above is the photo). */}
      <div className="border-t border-outline-variant">
        <MenuDishRow
          item={{ ...dish, imageUrl: null }}
          testIdPrefix="demo-dish"
          compact
          photoOpens={false}
          nameAsHeading={false}
          action={
            quantity > 0 ? (
              <QuantityStepper name={name} quantity={quantity} onChange={(q) => setQuantity(dish.id, q)} />
            ) : (
              <AddButton name={name} onAdd={() => setQuantity(dish.id, 1)} />
            )
          }
        />
      </div>

      <footer className="mt-auto border-t border-outline-variant bg-surface-container px-4 py-3">
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <span className="text-m3-label-large text-on-surface-variant">{t('menu.summary')}</span>
          <span className="font-mono text-m3-title-medium tabular-nums" data-testid="demo-total">
            {currency(total)}
          </span>
        </div>
        <EntButton fullWidth size="medium" onClick={onPlace} disabled={lines.length === 0} data-testid="demo-place" sx={{ minHeight: (theme: any) => theme.spacing(11) }}>
          {t('cart.place')}
        </EntButton>
      </footer>
    </div>
  );
}

/**
 * The guest's phone, working: the popular dishes snap past, the language can be changed on the phone itself (the page keeps its own),
 * a dish can be added, and "Place order" hands the order to the stage, which sets a ticket down on the kitchen's pass. The order is local
 * to this page: it never touches the real demo restaurant's cart.
 */
export function PhoneDemo({ label, prev, next, onOrder }: { label: string; prev: string; next: string; onOrder: (lines: DemoOrderLine[]) => void }) {
  const page = useLocale();
  const haptics = useHaptics();
  const [lang, setLangState] = React.useState<Locale>(page.locale);
  const [activeId, setActiveIdState] = React.useState(DEMO_DISHES[0].id);
  const activeRef = React.useRef(activeId);
  const { fire } = haptics;
  const [quantities, setQuantities] = React.useState<Record<string, number>>({});

  // A visitor who changes the page's language sees the phone follow; the phone's own switcher does not touch the page.
  React.useEffect(() => setLangState(page.locale), [page.locale]);

  const setActiveId = React.useCallback(
    (id: string) => {
      if (activeRef.current === id) return;
      activeRef.current = id;
      fire('tick');
      setActiveIdState(id);
    },
    [fire],
  );

  const setQuantity = (id: string, quantity: number) => {
    fire(!quantities[id] && quantity > 0 ? 'tap' : 'tick');
    setQuantities((q) => {
      const copy = { ...q };
      if (quantity <= 0) delete copy[id];
      else copy[id] = quantity;
      return copy;
    });
  };

  const place = () => {
    const lines = DEMO_DISHES.filter((d) => (quantities[d.id] ?? 0) > 0).map((d) => ({ id: d.id, quantity: quantities[d.id], name: d.name }));
    if (lines.length === 0) return;
    fire('success');
    setQuantities({});
    onOrder(lines);
  };

  return (
    <PhoneFrame label={label}>
      <LocaleScope locale={lang} className="h-full">
        <PhoneScreen
          lang={lang}
          setLang={setLangState}
          activeId={activeId}
          setActiveId={setActiveId}
          quantities={quantities}
          setQuantity={setQuantity}
          onPlace={place}
          prev={prev}
          next={next}
        />
      </LocaleScope>
    </PhoneFrame>
  );
}
