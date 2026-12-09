'use client';

import * as React from 'react';
import { EntButton, EntIcon, EntIconButton } from '@/design-system/ent';
import { resolveLocalizedText, useLocale, type MessageKey } from '@/i18n';
import { categoryIconOf, isCategoryIcon } from '@/lib/menu/category-icons';
import type { MenuCategory } from '@/lib/services';
import { CatalogDialog } from './CatalogDialog';
import { px44 } from './catalog-utils';

const SIZE_44 = { width: px44, height: px44 };

/**
 * Where categories are added, renamed, reordered and deleted. Guests see them in this order, so each row can move up or down;
 * after a move, focus stays on the same arrow (or the other one, when the row reached the end), so a keyboard user can keep going.
 */
export function CategoryManagerDialog({
  open,
  categories,
  onClose,
  onAdd,
  onRename,
  onDelete,
  onMove,
}: {
  open: boolean;
  categories: MenuCategory[];
  onClose: () => void;
  onAdd: () => void;
  onRename: (category: MenuCategory) => void;
  onDelete: (category: MenuCategory) => void;
  onMove: (category: MenuCategory, delta: -1 | 1) => Promise<void>;
}) {
  const { t, locale } = useLocale();
  const refocus = React.useRef<{ id: string; dir: 'up' | 'down' } | null>(null);

  React.useEffect(() => {
    const target = refocus.current;
    if (!target) return;
    refocus.current = null;
    const pick = (dir: string) => document.querySelector<HTMLButtonElement>(`[data-testid="category-${dir}-${target.id}"]:not(:disabled)`);
    (pick(target.dir) ?? pick(target.dir === 'up' ? 'down' : 'up'))?.focus();
  }, [categories]);

  const move = (category: MenuCategory, delta: -1 | 1) => {
    refocus.current = { id: category.id, dir: delta < 0 ? 'up' : 'down' };
    void onMove(category, delta);
  };

  return (
    <CatalogDialog
      open={open}
      title={t('adminCatalog.category.manageTitle')}
      onClose={onClose}
      data-testid="category-manager"
      actions={
        <>
          <EntButton variant="tonal" icon="add" onClick={onAdd} sx={{ minHeight: px44, marginInlineEnd: 'auto' }} data-testid="category-add">
            {t('adminCatalog.category.add')}
          </EntButton>
          <EntButton onClick={onClose} sx={{ minHeight: px44 }} data-testid="category-manager-done">
            {t('adminCatalog.shared.done')}
          </EntButton>
        </>
      }
    >
      <div className="flex flex-col gap-4 pt-2 text-on-surface">
        <p className="m-0 text-m3-body-medium text-on-surface-variant">{t('adminCatalog.category.manageHint')}</p>

        {categories.length === 0 ? (
          <p className="m-0 text-m3-body-large">{t('adminCatalog.category.empty')}</p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-2 p-0" data-testid="category-list">
            {categories.map((c, index) => {
              const name = resolveLocalizedText(c.name, locale);
              // The glyph guests see on this category's tab: the owner's choice, else the one its name gives.
              const icon = categoryIconOf(c);
              return (
                <li key={c.id} data-testid={`category-row-${c.id}`} className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-m3-lg border border-outline-variant bg-surface-container-low py-2 ps-4 pe-2">
                  <span
                    aria-hidden="true"
                    data-testid={`category-row-icon-${c.id}`}
                    data-icon={icon}
                    data-icon-source={isCategoryIcon(c.icon) ? 'chosen' : 'name'}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary-container"
                  >
                    <EntIcon name={icon} size={24} />
                  </span>
                  <div className="min-w-0 flex-1 basis-32">
                    <p className="m-0 text-m3-title-small">{name}</p>
                    <p className="m-0 text-m3-body-small text-on-surface-variant">
                      {c.items.length === 1 ? t('adminCatalog.menu.dishOne') : t('adminCatalog.menu.dishMany', { count: c.items.length })}
                    </p>
                    <span className="sr-only">{t('adminCatalog.categoryIcon.rowLabel', { icon: t(`adminCatalog.categoryIcon.names.${icon}` as MessageKey) })}</span>
                  </div>
                  <div className="flex items-center">
                    <EntIconButton icon="arrow_upward" label={t('adminCatalog.category.moveUp', { name })} disabled={index === 0} onClick={() => move(c, -1)} sx={SIZE_44} data-testid={`category-up-${c.id}`} />
                    <EntIconButton icon="arrow_downward" label={t('adminCatalog.category.moveDown', { name })} disabled={index === categories.length - 1} onClick={() => move(c, 1)} sx={SIZE_44} data-testid={`category-down-${c.id}`} />
                    <EntIconButton icon="edit" label={t('adminCatalog.category.rename', { name })} onClick={() => onRename(c)} sx={SIZE_44} data-testid={`category-rename-${c.id}`} />
                    <EntIconButton icon="delete" label={t('adminCatalog.category.delete', { name })} onClick={() => onDelete(c)} sx={SIZE_44} data-testid={`category-delete-${c.id}`} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </CatalogDialog>
  );
}
