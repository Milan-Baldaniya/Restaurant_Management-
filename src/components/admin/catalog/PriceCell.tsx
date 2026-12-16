'use client';

import * as React from 'react';
import { flushSync } from 'react-dom';
import { EntIconButton } from '@/design-system/ent';
import { useLocale, type MessageKey } from '@/i18n';
import type { MenuItem } from '@/lib/services';
import { MAX_PRICE, amountText, parseAmount, px44, saveErrorKey } from './catalog-utils';

/**
 * A dish's price, and the quickest way to change it: activate the price and it becomes a field. Enter (or the check button) saves,
 * Escape cancels, and leaving the field cancels too, because a price is money and an accidental tap away should not change it.
 * What the field says and what happened is read out to screen readers: the hint is part of the field's description, and the result
 * goes through `announce` (a live region on the page).
 */
export const PriceCell = React.memo(function PriceCell({
  item,
  name,
  onSave,
  announce,
}: {
  item: MenuItem;
  name: string;
  /** Saves the new price. Rejects when the service refuses; the cell then stays open and says why. */
  onSave: (item: MenuItem, price: number) => Promise<void>;
  announce: (message: string) => void;
}) {
  const { t, currency, number } = useLocale();
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState('');
  const [error, setError] = React.useState<MessageKey | null>(null);
  const [saving, setSaving] = React.useState(false);
  const button = React.useRef<HTMLButtonElement>(null);
  const input = React.useRef<HTMLInputElement>(null);
  const refocus = React.useRef(false);
  const editingRef = React.useRef(false);
  const openingRef = React.useRef(false);
  const uid = React.useId();

  const focusInput = () => {
    input.current?.focus({ preventScroll: true });
    input.current?.select();
  };

  const beginEditing = () => {
    openingRef.current = true;
    editingRef.current = true;
    setDraft(amountText(item.price));
    flushSync(() => setEditing(true));
    focusInput();
    window.setTimeout(() => {
      openingRef.current = false;
    }, 250);
  };

  React.useEffect(() => {
    editingRef.current = editing;
  }, [editing]);

  React.useEffect(() => {
    if (editing) {
      focusInput();
    } else if (refocus.current) {
      refocus.current = false;
      button.current?.focus();
    }
  }, [editing]);

  const stop = (focusButton: boolean) => {
    openingRef.current = false;
    refocus.current = focusButton;
    setEditing(false);
    setError(null);
  };

  const save = async () => {
    if (saving) return;
    const value = parseAmount(draft);
    if (value === null || value <= 0) return setError('adminCatalog.dish.priceInvalid');
    if (value > MAX_PRICE) return setError('adminCatalog.dish.priceTooHigh');
    if (value === item.price) return stop(true);
    setSaving(true);
    try {
      await onSave(item, value);
      announce(t('adminCatalog.row.priceSaved', { name, price: currency(value) }));
      stop(true);
    } catch (e) {
      setError(saveErrorKey(e));
    } finally {
      setSaving(false);
    }
  };

  const hintId = `${uid}-hint`;
  const errorId = `${uid}-error`;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      onBlur={(e) => {
        // Focus moving between the field and its own button is not leaving.
        if (editingRef.current && !saving && !e.currentTarget.contains(e.relatedTarget as Node | null)) {
          // On touch, replacing the pressed button with the input can produce one transient blur before the browser settles focus.
          if (openingRef.current) {
            window.setTimeout(() => {
              if (editingRef.current && input.current && document.activeElement !== input.current) focusInput();
            }, 0);
          } else {
            stop(false);
          }
        }
      }}
      className="flex flex-col items-end gap-1"
      data-testid={`price-form-${item.id}`}
    >
      <div className="flex items-center">
        <button
          ref={button}
          type="button"
          onPointerDown={(e) => {
            // A touch pointer would otherwise restore focus to this button after the input is mounted.
            e.preventDefault();
            if (!editingRef.current) beginEditing();
            else focusInput();
          }}
          onClick={(e) => {
            e.preventDefault();
            // Keyboard activation has no pointerdown; keep the original button path for Enter and Space.
            if (!editingRef.current) beginEditing();
            else focusInput();
          }}
          aria-label={t('adminCatalog.row.priceEdit', { name, price: currency(item.price) })}
          data-testid={`price-${item.id}`}
          className={`${editing ? 'invisible absolute' : 'hidden md:inline-flex md-state-layer'} min-h-11 min-w-11 items-center justify-end rounded-m3-sm px-2 font-mono text-m3-title-small tabular-nums text-on-surface underline decoration-outline decoration-dotted underline-offset-4`}
        >
          {currency(item.price)}
        </button>
        <input
          ref={input}
          value={editing ? draft : currency(item.price)}
          readOnly={!editing}
          tabIndex={editing ? 0 : -1}
          onPointerDown={(e) => {
            if (editingRef.current) return;
            // On touch, the input itself must receive the gesture so the native keyboard is allowed to open.
            e.preventDefault();
            e.currentTarget.readOnly = false;
            beginEditing();
          }}
          onClick={(e) => {
            if (editingRef.current) return;
            e.preventDefault();
            beginEditing();
          }}
          onChange={(e) => {
            setDraft(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => {
            if (!editingRef.current && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              beginEditing();
              return;
            }
            if (editingRef.current && e.key === 'Enter') {
              e.preventDefault();
              void save();
              return;
            }
            if (e.key !== 'Escape') return;
            e.preventDefault();
            announce(t('adminCatalog.row.priceCancelled'));
            stop(true);
          }}
          inputMode="decimal"
          autoComplete="off"
          aria-label={editing ? t('adminCatalog.row.priceInput', { name }) : t('adminCatalog.row.priceEdit', { name, price: currency(item.price) })}
          aria-describedby={editing ? (error ? `${hintId} ${errorId}` : hintId) : undefined}
          aria-invalid={error ? true : undefined}
          data-testid={`price-input-${item.id}`}
          className={editing
            ? 'h-11 w-20 touch-manipulation select-text rounded-m3-sm border border-outline bg-surface px-2 text-end font-mono text-m3-body-large tabular-nums text-on-surface outline-none focus:border-primary focus:outline focus:outline-2 focus:-outline-offset-1 focus:outline-primary aria-[invalid=true]:border-error'
            : 'inline-flex min-h-11 min-w-11 w-20 touch-manipulation select-text rounded-m3-sm border-0 bg-transparent px-2 text-end font-mono text-m3-title-small tabular-nums text-on-surface underline decoration-outline decoration-dotted underline-offset-4 outline-none focus:border-primary focus:outline focus:outline-2 focus:-outline-offset-1 focus:outline-primary md:hidden'}
        />
        {editing ? (
          <EntIconButton
            type="submit"
            icon="check"
            label={t('adminCatalog.row.priceSave', { name })}
            // Pressing the button must not blur the field first (Safari does not focus buttons on click), or the press would cancel.
            onMouseDown={(e: React.MouseEvent) => e.preventDefault()}
            onPointerDown={(e: React.PointerEvent) => {
              // The opening tap can land on this button after the input replaces the price label.
              if (!openingRef.current || draft !== amountText(item.price)) return;
              e.preventDefault();
              e.stopPropagation();
              focusInput();
            }}
            onClick={(e: React.MouseEvent) => {
              // Do not submit the opening tap; it belongs to the price field that was just activated.
              if (!openingRef.current || draft !== amountText(item.price)) return;
              e.preventDefault();
              e.stopPropagation();
              focusInput();
            }}
            sx={{ width: px44, height: px44 }}
            data-testid={`price-save-${item.id}`}
          />
        ) : null}
      </div>
      <span id={hintId} className="sr-only">
        {t('adminCatalog.row.priceHint')}
      </span>
      {error ? (
        <p id={errorId} role="alert" className="m-0 max-w-40 text-end text-m3-body-small text-error">
          {error === 'adminCatalog.dish.priceTooHigh' ? t(error, { max: number(MAX_PRICE + 0.01) }) : t(error)}
        </p>
      ) : null}
    </form>
  );
});
