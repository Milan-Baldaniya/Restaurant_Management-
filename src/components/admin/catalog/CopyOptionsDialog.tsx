'use client';

import * as React from 'react';
import { EntButton, EntCheckbox, EntIcon } from '@/design-system/ent';
import { resolveLocalizedText, useLocale, type MessageKey } from '@/i18n';
import { combosUsing } from '@/lib/menu/links';
import { choiceCount } from '@/lib/menu/option-draft';
import type { MenuCategory } from '@/lib/services';
import { CatalogDialog } from './CatalogDialog';
import { FormAlert } from './FormAlert';
import { WRAP_BUTTON, px44, saveErrorKey } from './catalog-utils';

/** A menu this long opens with its dish lists folded; a shorter one opens with every dish showing. */
const SHOW_ALL_BELOW = 40;

/**
 * Picks the dishes that should get the same sizes and extras: tick single dishes, or a whole category at once. The dish being edited is
 * not offered. What happens is said before it happens: a dish that already has sizes or extras gets these instead, and sizes are copied
 * as the amount above the cheapest, each dish keeping its own price. Copying is one bulk change, so it either happens to every picked
 * dish or to none, and a failure leaves the picks in place to try again.
 *
 * When the options hold a combo's dishes (`links`: the dishes they link to) they are copied too, so the other dishes become combos with the same parts. The database
 * refuses the impossible ones, and they are said here before anything is picked: a dish that is one of the combo's own dishes, and a dish that other combos use (it
 * cannot become a combo). A refusal that still comes back is said in words.
 */
export function CopyOptionsDialog({
  open,
  categories,
  excludeId,
  hasSizes,
  links = [],
  onClose,
  onCopy,
}: {
  open: boolean;
  categories: MenuCategory[];
  /** The dish whose options these are (it is not a target). Empty for a dish that is not saved yet. */
  excludeId: string;
  /** The options include a size group, so the note about prices is shown. */
  hasSizes: boolean;
  /** The dishes the options link to (a combo's parts); empty when the options hold no combo. */
  links?: readonly string[];
  onClose: () => void;
  /** Copies to these dish ids. Rejects when the service refuses. */
  onCopy: (ids: string[]) => Promise<void>;
}) {
  const { t, locale, number } = useLocale();
  const [picked, setPicked] = React.useState<ReadonlySet<string>>(() => new Set());
  const [folded, setFolded] = React.useState<Record<string, boolean>>({});
  const [busy, setBusy] = React.useState(false);
  const [failed, setFailed] = React.useState<MessageKey | null>(null);

  const hasCombo = links.length > 0;
  // Why a dish cannot get the combo's dishes, when it cannot (the same refusals the database makes).
  const blockedWhy = React.useMemo(() => {
    const why = new Map<string, MessageKey>();
    if (links.length === 0) return why;
    const everyDish = categories.flatMap((category) => category.items);
    for (const dish of everyDish) {
      if (links.includes(dish.id)) why.set(dish.id, 'adminCatalog.copy.blockedPart');
      else if (combosUsing(everyDish, dish.id).length > 0) why.set(dish.id, 'adminCatalog.copy.blockedUsed');
    }
    return why;
  }, [categories, links]);

  const groups = React.useMemo(
    () => categories.map((category) => ({ category, items: category.items.filter((item) => item.id !== excludeId) })).filter((group) => group.items.length > 0),
    [categories, excludeId],
  );
  const total = groups.reduce((sum, group) => sum + group.items.length, 0);
  const isOpen = (id: string) => !(folded[id] ?? total > SHOW_ALL_BELOW);
  const dishesText = (count: number) => (count === 1 ? t('adminCatalog.menu.dishOne') : t('adminCatalog.menu.dishMany', { count: number(count) }));

  const setMany = (ids: string[], on: boolean) =>
    setPicked((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });

  const copy = async () => {
    if (busy || picked.size === 0) return;
    setBusy(true);
    setFailed(null);
    try {
      await onCopy([...picked]);
    } catch (error) {
      setFailed(saveErrorKey(error, 'adminCatalog.bulk.failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <CatalogDialog
      open={open}
      title={t(hasCombo ? 'adminCatalog.copy.titleAll' : 'adminCatalog.copy.title')}
      onClose={onClose}
      data-testid="copy-options"
      actions={
        <>
          <EntButton variant="text" onClick={onClose} sx={{ minHeight: px44 }} data-testid="copy-cancel">
            {t('adminCatalog.shared.cancel')}
          </EntButton>
          <EntButton loading={busy} disabled={picked.size === 0} onClick={() => void copy()} sx={WRAP_BUTTON} data-testid="copy-confirm">
            {picked.size === 0 ? t('adminCatalog.copy.confirmNone') : t('adminCatalog.copy.confirm', { dishes: dishesText(picked.size) })}
          </EntButton>
        </>
      }
    >
      <div className="flex flex-col gap-4 pt-2 text-on-surface">
        {failed ? <FormAlert>{t(failed)}</FormAlert> : null}
        <p className="m-0 text-m3-body-medium text-on-surface-variant">{t(hasCombo ? 'adminCatalog.copy.introAll' : 'adminCatalog.copy.intro')}</p>
        <p className="m-0 flex items-start gap-2 text-m3-body-medium text-on-surface-variant">
          <EntIcon name="info" size={20} className="mt-0.5 shrink-0" />
          <span>{t('adminCatalog.copy.replaces')}</span>
        </p>
        {hasCombo ? (
          <p className="m-0 flex items-start gap-2 text-m3-body-medium text-on-surface-variant" data-testid="copy-combo-note">
            <EntIcon name="info" size={20} className="mt-0.5 shrink-0" />
            <span>{t('adminCatalog.copy.comboNote')}</span>
          </p>
        ) : null}
        {hasSizes ? (
          <p className="m-0 flex items-start gap-2 text-m3-body-medium text-on-surface-variant" data-testid="copy-sizes-note">
            <EntIcon name="info" size={20} className="mt-0.5 shrink-0" />
            <span>{t('adminCatalog.copy.sizesNote')}</span>
          </p>
        ) : null}

        {groups.length === 0 ? (
          <p className="m-0 text-m3-body-large" data-testid="copy-empty">
            {t('adminCatalog.copy.noDishes')}
          </p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {groups.map(({ category, items }) => {
              const ids = items.filter((item) => !blockedWhy.has(item.id)).map((item) => item.id);
              const chosen = ids.filter((id) => picked.has(id)).length;
              const name = resolveLocalizedText(category.name, locale);
              const open = isOpen(category.id);
              return (
                <li key={category.id} className="flex flex-col gap-1 rounded-m3-lg border border-outline-variant p-3" data-testid={`copy-category-${category.id}`}>
                  <div className="flex flex-wrap items-center justify-between gap-x-3">
                    <EntCheckbox
                      label={t('adminCatalog.row.selectCategory', { name })}
                      checked={ids.length > 0 && chosen === ids.length}
                      indeterminate={chosen > 0 && chosen < ids.length}
                      disabled={ids.length === 0}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setMany(ids, e.target.checked)}
                      data-testid={`copy-pick-category-${category.id}`}
                    />
                    <EntButton
                      variant="text"
                      icon={open ? 'keyboard_arrow_up' : 'keyboard_arrow_down'}
                      aria-expanded={open}
                      onClick={() => setFolded((prev) => ({ ...prev, [category.id]: open }))}
                      sx={WRAP_BUTTON}
                      data-testid={`copy-fold-${category.id}`}
                    >
                      {t('adminCatalog.copy.dishesIn', { name })}
                    </EntButton>
                  </div>
                  {open ? (
                    <ul className="m-0 flex list-none flex-col gap-0 p-0 ps-6">
                      {items.map((item) => {
                        const existing = choiceCount(item.options ?? []);
                        const why = blockedWhy.get(item.id);
                        return (
                          <li key={item.id} className="flex flex-col">
                            <EntCheckbox
                              label={resolveLocalizedText(item.name, locale)}
                              checked={picked.has(item.id)}
                              disabled={why !== undefined}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setMany([item.id], e.target.checked)}
                              data-testid={`copy-pick-${item.id}`}
                            />
                            {why ? <span className="ps-12 text-m3-body-small text-on-surface-variant" data-testid={`copy-blocked-${item.id}`}>{t(why)}</span> : null}
                            {existing > 0 && !why ? <span className="ps-12 text-m3-body-small text-on-surface-variant">{t('adminCatalog.copy.hasOptions', { count: number(existing) })}</span> : null}
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </CatalogDialog>
  );
}
