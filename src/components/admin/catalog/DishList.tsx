'use client';

import * as React from 'react';
import { EntButton, EntIcon, EntIconButton, EntMenu, type EntMenuProps } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import type { MenuCategory, MenuItem } from '@/lib/services';
import { DishRow, SelectBox, type RowHandlers } from './DishRow';
import type { DishGroup } from './menu-view';
import { px44 } from './catalog-utils';

export type { DishGroup } from './menu-view';

const SIZE_44 = { width: px44, height: px44 };

// EntMenu is a MUI Menu when it is given an anchor (focus handling, Escape, arrow keys), but its type lists only the unanchored form.
const AnchoredMenu = EntMenu as unknown as React.ComponentType<EntMenuProps & { anchorEl: HTMLElement | null; onClose: () => void }>;

export interface DishListProps {
  layout: 'cards' | 'table';
  groups: DishGroup[];
  /** Every category in menu order, so a section knows whether it can move up or down. */
  menuOrder: string[];
  /** How many dishes each category holds on the whole menu (a section shows "3 of 12" while a filter is on). */
  totals: Record<string, number>;
  /** A filter is narrowing the list: then a section is only as long as its matches, and an empty category has no heading. */
  filtering: boolean;
  /** Moving dishes and categories is allowed: no filter and no sort on. */
  reorder: boolean;
  isOpen: (categoryId: string) => boolean;
  onToggleSection: (categoryId: string) => void;
  limitOf: (categoryId: string) => number;
  onShowMore: (categoryId: string) => void;
  selected: ReadonlySet<string>;
  onSelectGroup: (items: MenuItem[], checked: boolean) => void;
  onMoveCategory: (category: MenuCategory, delta: -1 | 1) => void;
  onDuplicate: (item: MenuItem) => void;
  onDelete: (item: MenuItem) => void;
  handlers: Omit<RowHandlers, 'more'>;
}

interface HeaderProps {
  group: DishGroup;
  position: number;
  count: number;
  total: number;
  filtering: boolean;
  reorder: boolean;
  open: boolean;
  selected: ReadonlySet<string>;
  onToggle: () => void;
  onSelect: (checked: boolean) => void;
  onMove: (delta: -1 | 1) => void;
}

/** A category's line: select all its dishes, open or close it (with its count), and move it. */
function SectionHeader({ group, position, count, total, filtering, reorder, open, selected, onToggle, onSelect, onMove }: HeaderProps) {
  const { t, locale } = useLocale();
  const { category, items } = group;
  const name = resolveLocalizedText(category.name, locale);
  const picked = items.filter((i) => selected.has(i.id)).length;
  const all = items.length > 0 && picked === items.length;
  const countText = filtering ? t('adminCatalog.menu.resultCount', { shown: items.length, total }) : items.length === 1 ? t('adminCatalog.menu.dishOne') : t('adminCatalog.menu.dishMany', { count: items.length });
  return (
    <div className="flex items-center gap-1 ps-1">
      <SelectBox label={t('adminCatalog.row.selectCategory', { name })} checked={all} indeterminate={picked > 0 && !all} onChange={onSelect} testId={`group-select-${category.id}`} />
      <h2 className="m-0 min-w-0 flex-1 text-m3-title-medium">
        <button
          type="button"
          aria-expanded={open}
          onClick={onToggle}
          data-testid={`group-toggle-${category.id}`}
          className="md-state-layer flex min-h-11 w-full items-center gap-2 rounded-m3-md px-2 text-start"
        >
          <EntIcon name={open ? 'keyboard_arrow_down' : 'chevron_right'} size={24} />
          <span className="min-w-0 break-words">{name}</span>
          <span className="shrink-0 text-m3-body-medium font-normal text-on-surface-variant" data-testid={`group-count-${category.id}`}>
            {countText}
          </span>
        </button>
      </h2>
      <EntIconButton icon="arrow_upward" label={t('adminCatalog.category.moveUp', { name })} disabled={!reorder || position === 0} onClick={() => onMove(-1)} sx={SIZE_44} data-testid={`group-up-${category.id}`} />
      <EntIconButton icon="arrow_downward" label={t('adminCatalog.category.moveDown', { name })} disabled={!reorder || position === count - 1} onClick={() => onMove(1)} sx={SIZE_44} data-testid={`group-down-${category.id}`} />
    </div>
  );
}

function ShowMore({ category, left, onClick }: { category: MenuCategory; left: number; onClick: () => void }) {
  const { t, locale, number } = useLocale();
  return (
    <EntButton
      variant="tonal"
      icon="keyboard_arrow_down"
      onClick={onClick}
      aria-label={t('adminCatalog.row.showMoreLabel', { category: resolveLocalizedText(category.name, locale), count: left })}
      sx={{ minHeight: px44 }}
      data-testid={`group-more-${category.id}`}
    >
      {t('adminCatalog.row.showMore', { count: number(left) })}
    </EntButton>
  );
}

/**
 * The menu as sections, one per category. A section can be closed, shows its first dishes with a "show more" for the rest (so a
 * menu of hundreds keeps a small page), and carries the arrows that move the category. From 840px the dishes are table rows under
 * one set of column headings; below that each dish is a card.
 */
export function DishList(props: DishListProps) {
  const { layout, groups, menuOrder, totals, filtering, reorder, isOpen, onToggleSection, limitOf, onShowMore, selected, onSelectGroup, onMoveCategory, onDuplicate, onDelete, handlers } = props;
  const { t } = useLocale();
  const [menu, setMenu] = React.useState<{ item: MenuItem; anchor: HTMLElement } | null>(null);

  const rowHandlers = React.useMemo<RowHandlers>(() => ({ ...handlers, more: (item, anchor) => setMenu({ item, anchor }) }), [handlers]);
  const visible = groups.filter((g) => !filtering || g.items.length > 0);

  const sectionBody = (group: DishGroup) => {
    const { category, items } = group;
    const open = isOpen(category.id);
    const shown = items.slice(0, limitOf(category.id));
    const left = items.length - shown.length;
    return {
      open,
      left,
      header: (
        <SectionHeader
          group={group}
          position={menuOrder.indexOf(category.id)}
          count={menuOrder.length}
          total={totals[category.id] ?? items.length}
          filtering={filtering}
          reorder={reorder}
          open={open}
          selected={selected}
          onToggle={() => onToggleSection(category.id)}
          onSelect={(checked) => onSelectGroup(items, checked)}
          onMove={(delta) => onMoveCategory(category, delta)}
        />
      ),
      rows: shown.map((item, index) => (
        <DishRow key={item.id} item={item} layout={layout} selected={selected.has(item.id)} canUp={index > 0} canDown={index < items.length - 1} reorder={reorder} handlers={rowHandlers} />
      )),
    };
  };

  const rowMenu = menu ? (
    <AnchoredMenu
      open
      anchorEl={menu.anchor}
      onClose={() => setMenu(null)}
      items={[
        { value: 'duplicate', label: t('adminCatalog.row.duplicate'), icon: 'content_copy' },
        { divider: true },
        { value: 'delete', label: t('adminCatalog.shared.delete'), icon: 'delete', destructive: true },
      ]}
      onSelect={(value: string) => (value === 'duplicate' ? onDuplicate(menu.item) : onDelete(menu.item))}
    />
  ) : null;

  if (layout === 'cards') {
    return (
      <div className="flex flex-col gap-6" data-testid="dish-list">
        {visible.map((group) => {
          const { open, left, header, rows } = sectionBody(group);
          return (
            <section key={group.category.id} data-testid={`group-${group.category.id}`} className="flex flex-col gap-2">
              {header}
              {open ? (
                group.items.length === 0 ? (
                  <p className="m-0 ps-3 text-m3-body-medium text-on-surface-variant">{t('adminCatalog.menu.emptyCategory')}</p>
                ) : (
                  <ul className="m-0 flex list-none flex-col gap-3 p-0">{rows}</ul>
                )
              ) : null}
              {open && left > 0 ? (
                <div>
                  <ShowMore category={group.category} left={left} onClick={() => onShowMore(group.category.id)} />
                </div>
              ) : null}
            </section>
          );
        })}
        {rowMenu}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-m3-lg border border-outline-variant bg-surface-container-low" data-testid="dish-list">
      <table className="w-full table-fixed border-collapse text-start" data-testid="dish-table">
        <colgroup>
          <col className="w-14" />
          <col />
          <col className="w-40" />
          <col className="w-40" />
          <col className="w-52" />
        </colgroup>
        <thead>
          <tr className="text-m3-label-large text-on-surface-variant">
            <th scope="col" className="px-2 py-3 text-center font-medium">
              <span className="sr-only">{t('adminCatalog.menu.colSelect')}</span>
            </th>
            <th scope="col" className="px-2 py-3 text-start font-medium">
              {t('adminCatalog.menu.colDish')}
            </th>
            <th scope="col" className="px-2 py-3 text-end font-medium">
              {t('adminCatalog.menu.colPrice')}
            </th>
            <th scope="col" className="px-2 py-3 text-start font-medium">
              {t('adminCatalog.menu.colAvailable')}
            </th>
            <th scope="col" className="px-2 py-3 font-medium">
              <span className="sr-only">{t('adminCatalog.menu.colActions')}</span>
            </th>
          </tr>
        </thead>
        {visible.map((group) => {
          const { open, left, header, rows } = sectionBody(group);
          return (
            <tbody key={group.category.id} data-testid={`group-${group.category.id}`}>
              <tr className="border-t border-outline-variant bg-surface-container">
                <th scope="rowgroup" colSpan={5} className="px-1 py-1 text-start font-normal">
                  {header}
                </th>
              </tr>
              {open && group.items.length === 0 ? (
                <tr className="border-t border-outline-variant">
                  <td colSpan={5} className="px-4 py-3 text-m3-body-medium text-on-surface-variant">
                    {t('adminCatalog.menu.emptyCategory')}
                  </td>
                </tr>
              ) : null}
              {open ? rows : null}
              {open && left > 0 ? (
                <tr className="border-t border-outline-variant">
                  <td colSpan={5} className="px-3 py-2">
                    <ShowMore category={group.category} left={left} onClick={() => onShowMore(group.category.id)} />
                  </td>
                </tr>
              ) : null}
            </tbody>
          );
        })}
      </table>
      {rowMenu}
    </div>
  );
}
