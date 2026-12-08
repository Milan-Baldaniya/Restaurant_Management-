'use client';

import { EntButton, EntIconButton } from '@/design-system/ent';
import { useLocale } from '@/i18n';

const px44 = (theme: any) => theme.spacing(11);

/**
 * "Add" before a dish is in the order. Visible label first in its accessible name, so voice control and screen readers agree.
 * `opensSheet` is for a dish with options: it never adds at once, it opens the sheet where the guest chooses (assistive technology is told so).
 */
export function AddButton({ name, onAdd, opensSheet = false }: { name: string; onAdd: () => void; opensSheet?: boolean }) {
  const { t } = useLocale();
  return (
    <EntButton
      variant="tonal"
      icon="add"
      onClick={onAdd}
      data-testid="add"
      aria-label={t('menu.addLabel', { name })}
      aria-haspopup={opensSheet ? 'dialog' : undefined}
      sx={{ minHeight: px44, minWidth: (theme: any) => theme.spacing(22), whiteSpace: 'normal' }}
    >
      {t('menu.add')}
    </EntButton>
  );
}

/**
 * − 2 + once a dish is in the order. Both buttons are 44px, and each says which dish it changes. At quantity 1 the minus
 * becomes a bin, so what it does (remove the dish) is not a surprise. `plusOpensSheet` is for a dish with options: its plus opens the sheet (the
 * caller decides what `onChange(quantity + 1)` does) and the quantity is the total over all the dish's lines.
 */
export function QuantityStepper({
  name,
  quantity,
  onChange,
  plusOpensSheet = false,
}: {
  name: string;
  quantity: number;
  onChange: (quantity: number) => void;
  plusOpensSheet?: boolean;
}) {
  const { t, number } = useLocale();
  const last = quantity <= 1;
  return (
    <div role="group" aria-label={name} className="inline-flex items-center rounded-m3-full bg-secondary-container text-on-secondary-container">
      <EntIconButton
        icon={last ? 'delete' : 'remove'}
        label={last ? t('cart.removeLine', { name }) : t('menu.decrease', { name })}
        onClick={() => onChange(quantity - 1)}
        data-testid="decrease"
        sx={{ width: px44, height: px44, color: 'inherit' }}
      />
      <span className="min-w-8 text-center font-mono text-m3-title-medium tabular-nums" aria-live="polite" data-testid="quantity">
        {number(quantity)}
      </span>
      <EntIconButton
        icon="add"
        label={t('menu.increase', { name })}
        onClick={() => onChange(quantity + 1)}
        data-testid="increase"
        aria-haspopup={plusOpensSheet ? 'dialog' : undefined}
        sx={{ width: px44, height: px44, color: 'inherit' }}
      />
    </div>
  );
}
