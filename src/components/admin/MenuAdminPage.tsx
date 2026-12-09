'use client';

import * as React from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { EntButton, EntCheckbox, EntIcon, EntIconButton, EntSearch, useWindowSizeClass } from '@/design-system/ent';
import { resolveLocalizedText, useLocale, type LocalizedText } from '@/i18n';
import { combosUsing, isLinked } from '@/lib/menu/links';
import type { ItemOptionGroup, MenuBulkPatch, MenuCategory, MenuItem } from '@/lib/services';
import { FoodLoader } from '@/components/ui/FoodLoader';
import { useStaff } from '@/components/staff/StaffProvider';
import { AdminPage } from './AdminPage';
import { BulkBar, type BulkAction } from './catalog/BulkBar';
import { CategoryEditorDialog } from './catalog/CategoryEditorDialog';
import { CategoryManagerDialog } from './catalog/CategoryManagerDialog';
import { ConfirmDialog } from './catalog/ConfirmDialog';
import { DeleteBlockedDialog, type BlockedPart } from './catalog/DeleteBlockedDialog';
import { DishEditorDialog } from './catalog/DishEditorDialog';
import { DishList } from './catalog/DishList';
import type { RowHandlers } from './catalog/DishRow';
import { FilterPanel } from './catalog/FilterPanel';
import { ImportDialog } from './catalog/ImportDialog';
import { downloadCsv, menuToCsv } from './catalog/csv';
import { NO_FILTERS, buildView, filtersFromParams, isChanged, isFiltering, panelCount, queryWith, searchIndex, type MenuFilters } from './catalog/menu-view';
import { anyPendingTranslation, px44, withFreshWords } from './catalog/catalog-utils';
import { useCatalogSnackbar } from './catalog/useCatalogSnackbar';
import { useDialogTarget } from './catalog/useDialogTarget';
import { useTranslationPolling, useTranslationStatus } from './catalog/useTranslationStatus';

/** A menu this long opens with only its first category expanded; a shorter one opens fully. */
const EXPAND_ALL_BELOW = 40;
/** Dishes drawn per category before "Show more": the page stays light however long a category is. */
const PAGE_SIZE = 50;
/** The English name of a copied dish. It is dish content, not interface text, so it is not translated. */
const COPY_PREFIX = 'Copy of ';

const FILTERS_PANEL_ID = 'menu-filters-panel';

/** Dishes and categories: search, filter and sort, bulk edits, quick price and availability changes, ordering, and CSV in and out. */
export function MenuAdminPage() {
  // `useSearchParams` needs a Suspense boundary above it for the page to be built ahead of time.
  return (
    <React.Suspense fallback={null}>
      <MenuAdmin />
    </React.Suspense>
  );
}

const sameFilters = (a: MenuFilters, b: MenuFilters) => JSON.stringify(a) === JSON.stringify(b);
/** The filters as the address would hold them (trimmed search), so two spellings of the same state compare equal. */
const normalised = (f: MenuFilters) => filtersFromParams(new URLSearchParams(queryWith('', f)));

function MenuAdmin() {
  const { t, locale, number } = useLocale();
  const { restaurant, services } = useStaff();
  const sizeClass = useWindowSizeClass();
  const compact = sizeClass === 'compact';
  const cards = compact || sizeClass === 'medium';
  const admin = services?.admin ?? null;
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const [categories, setCategories] = React.useState<MenuCategory[] | null>(null);
  const [loadFailed, setLoadFailed] = React.useState(false);
  const [filters, setFilters] = React.useState<MenuFilters>(() => filtersFromParams(params));
  const [panelOpen, setPanelOpen] = React.useState<boolean | null>(() => (panelCount(filtersFromParams(params)) > 0 ? true : null));
  const [selected, setSelected] = React.useState<ReadonlySet<string>>(() => new Set());
  const [ui, setUi] = React.useState<{ key: string; open: Record<string, boolean>; limit: Record<string, number> }>({ key: '', open: {}, limit: {} });
  const [managerOpen, setManagerOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [bulkBusy, setBulkBusy] = React.useState(false);
  const [deleteFailed, setDeleteFailed] = React.useState(false);
  const [announcement, setAnnouncement] = React.useState('');
  const [translating, setTranslating] = React.useState(false);
  const dishEditor = useDialogTarget<{ item: MenuItem | null; copyOf?: string }>();
  const dishDelete = useDialogTarget<MenuItem>();
  const bulkDelete = useDialogTarget<string[]>();
  const categoryEditor = useDialogTarget<{ category: MenuCategory | null }>();
  const categoryDelete = useDialogTarget<MenuCategory>();
  // What stops a delete: dishes that combos still use, said instead of the "Delete?" question (the rows stay).
  const deleteBlocked = useDialogTarget<{ title: string; body: string; parts: BlockedPart[] }>();
  const importer = useDialogTarget<Record<string, never>>();
  const { show, snackbar } = useCatalogSnackbar(selected.size > 0);

  const nameOf = React.useCallback((text: LocalizedText) => resolveLocalizedText(text, locale), [locale]);
  const dishesText = (count: number) => (count === 1 ? t('adminCatalog.menu.dishOne') : t('adminCatalog.menu.dishMany', { count: number(count) }));

  // The latest menu for handlers that must not change identity (so memoised rows stay still).
  const menuRef = React.useRef<MenuCategory[] | null>(null);
  menuRef.current = categories;

  const reload = React.useCallback(async () => {
    if (!admin || !restaurant) return;
    try {
      setCategories(await admin.menu.list(restaurant));
      setLoadFailed(false);
    } catch {
      setLoadFailed(true);
    }
  }, [admin, restaurant]);

  React.useEffect(() => {
    void reload();
  }, [reload]);

  // ── Automatic translation ──────────────────────────────────────────────────────────────────────────────────────────────
  // While a language is waiting to be translated the menu is read again every few seconds (for two minutes at the most), so the
  // words appear without a refresh. Those reads take only the words and are silent: a failed one is not an error worth showing, and
  // one that lands while the owner changes a price must not undo it.
  const translation = useTranslationStatus();
  const refreshTranslation = translation.refresh;
  const waitingForTranslation = React.useMemo(() => anyPendingTranslation((categories ?? []).flatMap((c) => [c.translationState, ...c.items.map((i) => i.translationState)])), [categories]);
  const pollMenu = React.useCallback(async () => {
    if (!admin || !restaurant) return;
    const [fresh] = await Promise.all([admin.menu.list(restaurant).catch(() => null), refreshTranslation()]);
    if (fresh) setCategories((current) => (current ? withFreshWords(current, fresh) : fresh));
  }, [admin, restaurant, refreshTranslation]);
  const restartPolling = useTranslationPolling(waitingForTranslation, pollMenu);

  // ── Filters and the address ────────────────────────────────────────────────────────────────────────────────────────
  // The filters live in state (typing must not wait for a navigation) and are copied into the query string a moment after they
  // settle, with `replace`, so the history is not filled and the page does not jump. A link with a query is read once, at the start.
  // An address that arrives and is not one this page just wrote (the Menu item in the navigation, say) is taken as "start again".
  const filtersRef = React.useRef(filters);
  filtersRef.current = filters;
  const pendingWrites = React.useRef<string[]>([]);

  React.useEffect(() => {
    const handle = setTimeout(() => {
      const current = window.location.search.replace(/^\?/, '');
      const want = queryWith('', filters);
      if (queryWith('', filtersFromParams(new URLSearchParams(current))) === want) return;
      pendingWrites.current.push(want);
      const next = queryWith(current, filters);
      router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false });
    }, 250);
    return () => clearTimeout(handle);
  }, [filters, pathname, router]);

  React.useEffect(() => {
    const fromAddress = filtersFromParams(params);
    const at = pendingWrites.current.indexOf(queryWith('', fromAddress));
    if (at >= 0) {
      // Our own write arriving (possibly after the person typed more): the page already shows something newer, so leave it.
      pendingWrites.current.splice(0, at + 1);
      return;
    }
    if (!sameFilters(fromAddress, normalised(filtersRef.current))) setFilters(fromAddress);
  }, [params]);

  const update = React.useCallback((patch: Partial<MenuFilters>) => setFilters((f) => ({ ...f, ...patch })), []);
  const clearFilters = () => setFilters(NO_FILTERS);

  const deferredQuery = React.useDeferredValue(filters.q);
  const effective = React.useMemo(() => ({ ...filters, q: deferredQuery }), [filters, deferredQuery]);
  const index = React.useMemo(() => searchIndex(categories ?? []), [categories]);
  const view = React.useMemo(() => buildView(categories ?? [], effective, index, nameOf, locale), [categories, effective, index, nameOf, locale]);

  const list = React.useMemo(() => categories ?? [], [categories]);
  const everyDish = React.useMemo(() => list.flatMap((c) => c.items), [list]);
  const filtering = isFiltering(effective);
  const changed = isChanged(filters);
  // Arrows move a dish or a category within the plain menu; with a filter or a sort on, "up" would not mean one place up.
  const reorder = !isChanged(effective);
  const menuOrder = React.useMemo(() => list.map((c) => c.id), [list]);
  const totals = React.useMemo(() => Object.fromEntries(list.map((c) => [c.id, c.items.length])), [list]);
  const dishTotal = view.total;

  // ── Which sections are open, how many dishes they show ─────────────────────────────────────────────────────────────────
  // A new set of filters starts these over (a section the person closed must open again if it now holds the matches).
  const viewKey = JSON.stringify([effective.q.trim(), effective.cat, effective.diet, effective.avail, effective.popular, effective.sort]);
  const open = ui.key === viewKey ? ui.open : {};
  const limit = ui.key === viewKey ? ui.limit : {};
  const viewKeyRef = React.useRef(viewKey);
  viewKeyRef.current = viewKey;
  const changeUi = React.useCallback((fn: (open: Record<string, boolean>, limit: Record<string, number>) => { open?: Record<string, boolean>; limit?: Record<string, number> }) => {
    setUi((prev) => {
      const key = viewKeyRef.current;
      const base = prev.key === key ? prev : { key, open: {}, limit: {} };
      const next = fn(base.open, base.limit);
      return { key, open: next.open ?? base.open, limit: next.limit ?? base.limit };
    });
  }, []);
  const isOpen = (id: string) => open[id] ?? (filtering || dishTotal < EXPAND_ALL_BELOW || id === menuOrder[0]);
  const limitOf = (id: string) => limit[id] ?? PAGE_SIZE;

  // ── Selection ──────────────────────────────────────────────────────────────────────────────────────────────────────────
  const viewIds = React.useMemo(() => new Set(view.groups.flatMap((g) => g.items.map((i) => i.id))), [view]);
  // Dishes that left the view (a filter was added, or they were deleted) leave the selection, so an action never reaches one that is not shown.
  React.useEffect(() => {
    setSelected((prev) => {
      const kept = Array.from(prev).filter((id) => viewIds.has(id));
      return kept.length === prev.size ? prev : new Set(kept);
    });
  }, [viewIds]);
  const selectedIds = React.useMemo(() => Array.from(selected).filter((id) => viewIds.has(id)), [selected, viewIds]);
  const allSelected = viewIds.size > 0 && selectedIds.length === viewIds.size;

  // ── After a move, put the keyboard back on the arrow that was used (or its twin when that one has reached the end) ────────
  const refocus = React.useRef<{ primary: string; fallback: string } | null>(null);
  React.useEffect(() => {
    const target = refocus.current;
    if (!target) return;
    refocus.current = null;
    const pick = (testId: string) => document.querySelector<HTMLButtonElement>(`[data-testid="${testId}"]:not(:disabled)`);
    (pick(target.primary) ?? pick(target.fallback))?.focus();
  }, [categories]);

  const announce = React.useCallback((message: string) => setAnnouncement(message), []);

  const patchItems = React.useCallback((ids: ReadonlySet<string>, patch: Partial<MenuItem>) => {
    setCategories((prev) => prev && prev.map((c) => (c.items.some((i) => ids.has(i.id)) ? { ...c, items: c.items.map((i) => (ids.has(i.id) ? { ...i, ...patch } : i)) } : c)));
  }, []);

  const findItem = (id: string) => menuRef.current?.flatMap((c) => c.items).find((i) => i.id === id);

  const moveDish = React.useCallback(
    async (item: MenuItem, delta: -1 | 1) => {
      if (!admin || !restaurant) return;
      const before = menuRef.current;
      const category = before?.find((c) => c.id === item.categoryId);
      if (!before || !category) return;
      const at = category.items.findIndex((i) => i.id === item.id);
      const to = at + delta;
      if (at < 0 || to < 0 || to >= category.items.length) return;
      const items = [...category.items];
      [items[at], items[to]] = [items[to], items[at]];
      setCategories(before.map((c) => (c.id === category.id ? { ...c, items } : c)));
      changeUi((_o, l) => ({ limit: { ...l, [category.id]: Math.max(l[category.id] ?? PAGE_SIZE, to + 1) } }));
      refocus.current = { primary: `${delta < 0 ? 'up' : 'down'}-${item.id}`, fallback: `${delta < 0 ? 'down' : 'up'}-${item.id}` };
      announce(t('adminCatalog.row.moved', { name: nameOf(item.name), position: to + 1, category: nameOf(category.name) }));
      try {
        await admin.menu.reorderItems(restaurant, category.id, items.map((i) => i.id));
      } catch {
        setCategories(before);
        show(t('adminCatalog.shared.saveError'));
      }
    },
    [admin, restaurant, t, nameOf, show, announce, changeUi],
  );

  // ── Row actions (stable, so rows that did not change are not redrawn) ───────────────────────────────────────────────────────
  const handlers = React.useMemo<Omit<RowHandlers, 'more'>>(
    () => ({
      announce,
      select: (id, checked) =>
        setSelected((prev) => {
          if (prev.has(id) === checked) return prev;
          const next = new Set(prev);
          if (checked) next.add(id);
          else next.delete(id);
          return next;
        }),
      toggle: async (id, isAvailable) => {
        if (!admin || !restaurant) return;
        const item = findItem(id);
        patchItems(new Set([id]), { isAvailable });
        try {
          await admin.menu.bulkUpdate(restaurant, [id], { isAvailable });
          if (item) show(t(isAvailable ? 'adminCatalog.menu.nowAvailable' : 'adminCatalog.menu.nowSoldOut', { name: nameOf(item.name) }));
        } catch {
          patchItems(new Set([id]), { isAvailable: !isAvailable });
          show(t('adminCatalog.shared.saveError'));
        }
      },
      savePrice: async (item, price) => {
        if (!admin || !restaurant) return;
        // The whole dish is sent (the service has no price-only call); the latest copy, so a switch flipped a moment ago is kept.
        const saved = await admin.menu.saveItem(restaurant, { ...(findItem(item.id) ?? item), price });
        patchItems(new Set([item.id]), { price: saved.price });
      },
      edit: (item) => dishEditor.show({ item }),
      move: (item, delta) => void moveDish(item, delta),
    }),
    // `findItem` and the dialog targets read a ref or are stable setters; the rest are what changes what a handler does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [admin, restaurant, t, nameOf, show, announce, patchItems, moveDish],
  );

  if (!admin || !restaurant) return null;

  // `focus` is false when the arrow is in the categories dialog, which puts the keyboard back on its own arrow.
  const moveCategory = async (category: MenuCategory, delta: -1 | 1, focus = true) => {
    const before = menuRef.current;
    if (!before) return;
    const at = before.findIndex((c) => c.id === category.id);
    const to = at + delta;
    if (at < 0 || to < 0 || to >= before.length) return;
    const next = [...before];
    [next[at], next[to]] = [next[to], next[at]];
    setCategories(next.map((c, i) => ({ ...c, sortOrder: i + 1 })));
    if (focus) refocus.current = { primary: `group-${delta < 0 ? 'up' : 'down'}-${category.id}`, fallback: `group-${delta < 0 ? 'down' : 'up'}-${category.id}` };
    show(t('adminCatalog.category.moved', { name: nameOf(category.name), position: to + 1 }));
    try {
      await admin.menu.reorderCategories(restaurant, next.map((c) => c.id));
    } catch {
      setCategories(before);
      show(t('adminCatalog.shared.saveError'));
    }
  };

  // Queues every missing and every failed translation. The same call serves "Translate missing languages" and "Try again".
  const translateMissing = async () => {
    if (translating) return;
    setTranslating(true);
    try {
      if (!(await translation.fillMissing())) return show(t('adminCatalog.translation.startError'));
      show(t('adminCatalog.translation.started'));
      await pollMenu();
      restartPolling();
    } finally {
      setTranslating(false);
    }
  };
  const failedTranslations = translation.enabled ? (translation.status?.failed ?? 0) : 0;

  const defaultCategoryId = filters.cat && list.some((c) => c.id === filters.cat) ? filters.cat : (list[0]?.id ?? '');

  // With no category there is nowhere to put a dish: the form says so and offers to add one right there, so "Add dish" always opens it.
  const addDish = () => dishEditor.show({ item: null });

  const duplicate = (item: MenuItem) =>
    dishEditor.show({ item: { ...item, id: '', name: { ...item.name, en: `${COPY_PREFIX}${item.name.en?.trim() || nameOf(item.name)}` } }, copyOf: nameOf(item.name) });

  const saveDish = async (dish: MenuItem) => {
    const saved = await admin.menu.saveItem(restaurant, dish);
    await reload();
    dishEditor.hide();
    show(t(dish.id ? 'adminCatalog.menu.saved' : 'adminCatalog.menu.added', { name: nameOf(saved.name) }));
  };

  // A dish made from inside the combo's dish picker: an ordinary solo dish, saved, the list refreshed, and handed back so the picker can pick it at once.
  const createDishForCombo = async (dish: MenuItem): Promise<MenuItem> => {
    const saved = await admin.menu.saveItem(restaurant, dish);
    await reload();
    show(t('adminCatalog.menu.added', { name: nameOf(saved.name) }));
    return saved;
  };

  // The sizes and extras of the dish being edited, copied to other dishes in one bulk change. Throws when the service refuses, so the picker can say so.
  const copyOptions = async (options: ItemOptionGroup[], dishIds: string[]) => {
    const patch: MenuBulkPatch = { options };
    await admin.menu.bulkUpdate(restaurant, dishIds, patch);
    await reload();
    // Combo dishes travel with the sizes and extras: then it is not only sizes and extras that were copied.
    show(t(options.some((group) => group.choices.some(isLinked)) ? 'adminCatalog.copy.doneAll' : 'adminCatalog.copy.done', { dishes: dishesText(dishIds.length) }));
  };

  const removeDish = async () => {
    const item = dishDelete.target;
    if (!item) return;
    setBusy(true);
    setDeleteFailed(false);
    try {
      await admin.menu.deleteItem(restaurant, item.id);
      await reload();
      dishDelete.hide();
      dishEditor.hide();
      show(t('adminCatalog.menu.deleted', { name: nameOf(item.name) }));
    } catch {
      setDeleteFailed(true);
    } finally {
      setBusy(false);
    }
  };

  // `icon` comes from the category form's Icon field: a name from the list, null for "Automatic". The service keeps the stored icon when it is not mentioned.
  const saveCategory = async (name: LocalizedText, icon?: string | null) => {
    const editing = categoryEditor.target?.category ?? null;
    const input: Pick<MenuCategory, 'id' | 'name' | 'icon'> = { id: editing?.id ?? '', name, icon };
    const saved = await admin.menu.saveCategory(restaurant, input);
    await reload();
    categoryEditor.hide();
    show(t(editing ? 'adminCatalog.category.saved' : 'adminCatalog.category.added', { name: nameOf(saved.name) }));
  };

  // A category added from inside the dish form: saved, the list refreshed, and handed back so the form can pick it.
  const createCategoryForDish = async (name: LocalizedText): Promise<MenuCategory> => {
    const saved = await admin.menu.saveCategory(restaurant, { id: '', name });
    await reload();
    show(t('adminCatalog.category.added', { name: nameOf(saved.name) }));
    return saved;
  };

  const removeCategory = async () => {
    const category = categoryDelete.target;
    if (!category) return;
    setBusy(true);
    setDeleteFailed(false);
    try {
      await admin.menu.deleteCategory(restaurant, category.id);
      await reload();
      categoryDelete.hide();
      show(t('adminCatalog.category.deleted', { name: nameOf(category.name) }));
    } catch {
      setDeleteFailed(true);
    } finally {
      setBusy(false);
    }
  };

  // A dish that a combo uses is not deleted by the screens: the rows stay, and the owner is told which combos use it. Dishes deleted together with the combos that
  // use them (a whole category, a selection) leave nothing dangling, so only the combos that would be left behind count.
  const usedParts = (ids: ReadonlySet<string>): BlockedPart[] =>
    everyDish.flatMap((dish) => {
      if (!ids.has(dish.id)) return [];
      const users = combosUsing(everyDish, dish.id).filter((combo) => !ids.has(combo.id));
      return users.length > 0 ? [{ dish: nameOf(dish.name), combos: users.map((combo) => nameOf(combo.name)) }] : [];
    });

  const askDeleteDish = (item: MenuItem) => {
    setDeleteFailed(false);
    const parts = usedParts(new Set([item.id]));
    if (parts.length > 0) return deleteBlocked.show({ title: t('adminCatalog.combo.blockedTitle', { name: nameOf(item.name) }), body: t('adminCatalog.combo.blockedBody'), parts });
    dishDelete.show(item);
  };
  const askDeleteCategory = (category: MenuCategory) => {
    setDeleteFailed(false);
    const parts = usedParts(new Set(category.items.map((dish) => dish.id)));
    if (parts.length > 0) return deleteBlocked.show({ title: t('adminCatalog.combo.blockedTitle', { name: nameOf(category.name) }), body: t('adminCatalog.combo.blockedBodyCategory'), parts });
    categoryDelete.show(category);
  };

  // ── Bulk ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const runBulk = async (action: BulkAction) => {
    const ids = selectedIds;
    if (ids.length === 0) return;
    if (action.kind === 'delete') {
      setDeleteFailed(false);
      const parts = usedParts(new Set(ids));
      if (parts.length > 0) return deleteBlocked.show({ title: t('adminCatalog.combo.blockedTitleMany'), body: t('adminCatalog.combo.blockedBody'), parts });
      return bulkDelete.show(ids);
    }
    const idSet = new Set(ids);
    setBulkBusy(true);
    try {
      if (action.kind === 'move') {
        await admin.menu.bulkUpdate(restaurant, ids, { categoryId: action.categoryId });
        await reload();
        const target = list.find((c) => c.id === action.categoryId);
        show(t('adminCatalog.bulk.doneMoved', { dishes: dishesText(ids.length), category: target ? nameOf(target.name) : '' }));
      } else {
        const patch = { available: { isAvailable: true }, soldout: { isAvailable: false }, popular: { isPopular: true }, unpopular: { isPopular: false } }[action.kind];
        await admin.menu.bulkUpdate(restaurant, ids, patch);
        patchItems(idSet, patch);
        const done = { available: 'doneAvailable', soldout: 'doneSoldOut', popular: 'donePopular', unpopular: 'doneNotPopular' } as const;
        show(t(`adminCatalog.bulk.${done[action.kind]}`, { dishes: dishesText(ids.length) }));
      }
      setSelected(new Set());
    } catch {
      show(t('adminCatalog.bulk.failed'));
      await reload();
    } finally {
      setBulkBusy(false);
    }
  };

  const removeSelected = async () => {
    const ids = bulkDelete.target;
    if (!ids) return;
    setBusy(true);
    setDeleteFailed(false);
    try {
      await admin.menu.bulkDelete(restaurant, ids);
      await reload();
      bulkDelete.hide();
      setSelected(new Set());
      show(t('adminCatalog.bulk.doneDeleted', { dishes: dishesText(ids.length) }));
    } catch {
      setDeleteFailed(true);
    } finally {
      setBusy(false);
    }
  };

  // ── CSV ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const exportCsv = () => {
    if (dishTotal === 0) return show(t('adminCatalog.menu.exportEmpty'));
    downloadCsv(`menu-${restaurant.slug}-${new Date().toISOString().slice(0, 10)}.csv`, menuToCsv(list));
    show(t('adminCatalog.menu.exported', { count: number(dishTotal) }));
  };

  const doomed = categoryDelete.target;
  const doomedBody =
    doomed === null
      ? ''
      : doomed.items.length === 0
        ? t('adminCatalog.category.deleteBodyEmpty')
        : doomed.items.length === 1
          ? t('adminCatalog.category.deleteBodyOne')
          : t('adminCatalog.category.deleteBodyMany', { count: doomed.items.length });

  const panelVisible = panelOpen ?? (!compact || panelCount(filters) > 0);
  const filterCount = panelCount(filters);
  const filtersLabel = filterCount > 0 ? t('adminCatalog.filters.toggleCount', { count: number(filterCount) }) : t('adminCatalog.filters.toggle');
  const countText = view.total === 1 ? t('adminCatalog.menu.resultCountOne', { shown: number(view.shown) }) : t('adminCatalog.menu.resultCount', { shown: number(view.shown), total: number(view.total) });

  return (
    <AdminPage description={t('adminCatalog.menu.description')}>
      {/* Stays at the top of the scrolling area, so searching and adding a dish are always one tap away. */}
      <div className="sticky top-0 z-sticky -mx-4 flex items-center gap-2 bg-surface-container-lowest px-4 py-2 m3-medium:-mx-6 m3-medium:gap-3 m3-medium:px-6" data-testid="menu-toolbar">
        <div className="min-w-0 flex-1 m3-medium:max-w-md">
          <EntSearch label={t('adminCatalog.menu.searchLabel')} value={filters.q} onChange={(e: any) => update({ q: e.target.value })} onClear={() => update({ q: '' })} width="100%" />
        </div>
        {compact ? (
          <>
            <EntIconButton
              icon="tune"
              label={filtersLabel}
              variant={filterCount > 0 ? 'tonal' : 'standard'}
              aria-expanded={panelVisible}
              aria-controls={FILTERS_PANEL_ID}
              onClick={() => setPanelOpen(!panelVisible)}
              sx={{ width: px44, height: px44 }}
              data-testid="filters-toggle"
            />
            <EntIconButton icon="create_new_folder" label={t('adminCatalog.category.add')} variant="tonal" onClick={() => categoryEditor.show({ category: null })} sx={{ width: px44, height: px44 }} data-testid="add-category" />
            <EntIconButton icon="add" label={t('adminCatalog.menu.addDish')} variant="filled" onClick={addDish} sx={{ width: px44, height: px44 }} data-testid="add-dish" />
          </>
        ) : (
          <>
            <EntButton variant={filterCount > 0 ? 'tonal' : 'outlined'} icon="tune" aria-expanded={panelVisible} aria-controls={FILTERS_PANEL_ID} onClick={() => setPanelOpen(!panelVisible)} sx={{ minHeight: px44 }} data-testid="filters-toggle">
              {filtersLabel}
            </EntButton>
            <EntButton variant="tonal" icon="create_new_folder" onClick={() => categoryEditor.show({ category: null })} sx={{ minHeight: px44 }} data-testid="add-category">
              {t('adminCatalog.category.add')}
            </EntButton>
            <EntButton icon="add" onClick={addDish} sx={{ minHeight: px44 }} data-testid="add-dish">
              {t('adminCatalog.menu.addDish')}
            </EntButton>
          </>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <EntButton variant="text" icon="category" onClick={() => setManagerOpen(true)} sx={{ minHeight: px44 }} data-testid="manage-categories">
            {t('adminCatalog.menu.manageCategories')}
          </EntButton>
          <EntButton variant="text" icon="upload" onClick={() => importer.show({})} sx={{ minHeight: px44 }} data-testid="import-csv">
            {t('adminCatalog.menu.importCsv')}
          </EntButton>
          <EntButton variant="text" icon="download" onClick={exportCsv} sx={{ minHeight: px44 }} data-testid="export-csv">
            {t('adminCatalog.menu.exportCsv')}
          </EntButton>
          {translation.enabled ? (
            <EntButton variant="text" icon="translate" loading={translating} onClick={() => void translateMissing()} sx={{ minHeight: px44 }} data-testid="translate-missing">
              {t('adminCatalog.translation.action')}
            </EntButton>
          ) : null}
        </div>

        {/* Quiet and not in the way: the menu is fully usable, and guests meanwhile read the original text. */}
        {failedTranslations > 0 ? (
          <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-m3-md border border-outline-variant bg-surface-container-low py-1 ps-4 pe-2 text-on-surface" data-testid="translation-failed">
            <span className="flex text-error">
              <EntIcon name="error" size={20} />
            </span>
            <p className="m-0 min-w-0 flex-1 basis-48 text-m3-body-medium">
              {failedTranslations === 1 ? t('adminCatalog.translation.failedOne') : t('adminCatalog.translation.failedMany', { count: number(failedTranslations) })}
            </p>
            <EntButton variant="text" loading={translating} onClick={() => void translateMissing()} sx={{ minHeight: px44 }} data-testid="translation-retry">
              {t('common.retry')}
            </EntButton>
          </div>
        ) : null}

        {/* With no category there is nothing to filter or sort yet. */}
        {panelVisible && !(categories !== null && list.length === 0) ? <FilterPanel id={FILTERS_PANEL_ID} filters={filters} categories={list} onChange={update} /> : null}

        {categories !== null && dishTotal > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <p className="m-0 text-m3-body-medium text-on-surface-variant" role="status" aria-live="polite" data-testid="result-count">
              {countText}
            </p>
            {changed ? (
              <EntButton variant="text" icon="filter_alt_off" onClick={clearFilters} sx={{ minHeight: px44 }} data-testid="clear-filters">
                {t('adminCatalog.menu.clearFilters')}
              </EntButton>
            ) : null}
          </div>
        ) : null}
      </div>

      {categories === null && !loadFailed ? <FoodLoader fullScreen={false} text={t('common.loading')} /> : null}

      {loadFailed ? (
        <section className="flex flex-col items-start gap-3 py-4" data-testid="menu-load-error">
          <h2 className="m-0 text-m3-title-large">{t('adminCatalog.menu.loadError')}</h2>
          <EntButton icon="refresh" onClick={() => void reload()} sx={{ minHeight: px44 }}>
            {t('common.retry')}
          </EntButton>
        </section>
      ) : null}

      {categories !== null && list.length === 0 ? (
        <section className="flex flex-col gap-5 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4 m3-medium:p-6" data-testid="menu-empty">
          <div className="flex flex-col gap-1">
            <h2 className="m-0 text-m3-title-large">{t('adminCatalog.menu.emptyTitle')}</h2>
            <p className="m-0 text-m3-body-large text-on-surface-variant">{t('adminCatalog.menu.emptyBody')}</p>
          </div>
          <ol className="m-0 flex list-none flex-col gap-4 p-0">
            <li className="flex flex-wrap items-center gap-x-4 gap-y-3">
              <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-m3-full bg-primary text-m3-label-large text-on-primary">
                1
              </span>
              <div className="flex min-w-0 flex-1 basis-56 flex-col">
                <p className="m-0 text-m3-title-medium">{t('adminCatalog.menu.stepCategoryTitle')}</p>
                <p className="m-0 text-m3-body-medium text-on-surface-variant">{t('adminCatalog.menu.stepCategoryBody')}</p>
              </div>
              <EntButton icon="create_new_folder" onClick={() => categoryEditor.show({ category: null })} sx={{ minHeight: px44 }} data-testid="empty-add-category">
                {t('adminCatalog.category.add')}
              </EntButton>
            </li>
            <li className="flex flex-wrap items-center gap-x-4 gap-y-3">
              <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-m3-full bg-surface-container-highest text-m3-label-large text-on-surface-variant">
                2
              </span>
              <div className="flex min-w-0 flex-1 basis-56 flex-col">
                <p className="m-0 text-m3-title-medium text-on-surface-variant">{t('adminCatalog.menu.stepDishTitle')}</p>
                <p className="m-0 text-m3-body-medium text-on-surface-variant">{t('adminCatalog.menu.stepDishBody')}</p>
                <p className="m-0 text-m3-body-small text-on-surface-variant">{t('adminCatalog.menu.stepDishLocked')}</p>
              </div>
              <EntButton variant="tonal" icon="add" disabled sx={{ minHeight: px44 }} data-testid="empty-add-dish">
                {t('adminCatalog.menu.addDish')}
              </EntButton>
            </li>
          </ol>
        </section>
      ) : null}

      {/* Categories exist but nothing is on the menu yet: the next step is the first dish. */}
      {categories !== null && list.length > 0 && dishTotal === 0 && !filtering ? (
        <section className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4 m3-medium:p-6" data-testid="menu-no-dishes">
          <div className="flex min-w-0 flex-1 basis-64 flex-col gap-1">
            <h2 className="m-0 text-m3-title-large">{t('adminCatalog.menu.noDishesTitle')}</h2>
            <p className="m-0 text-m3-body-large text-on-surface-variant">{t('adminCatalog.menu.noDishesBody')}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <EntButton icon="add" onClick={addDish} sx={{ minHeight: px44 }} data-testid="empty-add-dish">
              {t('adminCatalog.menu.addDish')}
            </EntButton>
            <EntButton variant="tonal" icon="create_new_folder" onClick={() => categoryEditor.show({ category: null })} sx={{ minHeight: px44 }} data-testid="empty-add-category">
              {t('adminCatalog.category.add')}
            </EntButton>
          </div>
        </section>
      ) : null}

      {list.length > 0 && filtering && view.shown === 0 ? (
        <section className="flex flex-col items-start gap-3 py-4" data-testid="menu-no-results">
          <h2 className="m-0 text-m3-title-large">{t('adminCatalog.menu.noResults')}</h2>
          <p className="m-0 text-m3-body-large text-on-surface-variant">{t('adminCatalog.menu.noResultsHint')}</p>
          <EntButton variant="tonal" icon="filter_alt_off" onClick={clearFilters} sx={{ minHeight: px44 }} data-testid="no-results-clear">
            {t('adminCatalog.menu.clearFilters')}
          </EntButton>
        </section>
      ) : null}

      {list.length > 0 && !(filtering && view.shown === 0) ? (
        <div className="flex flex-col gap-3">
          {view.shown > 0 ? (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
              <EntCheckbox
                label={t('adminCatalog.row.selectAllView', { count: number(view.shown) })}
                checked={allSelected}
                indeterminate={selectedIds.length > 0 && !allSelected}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSelected(e.target.checked ? new Set(viewIds) : new Set())}
                data-testid="select-all-view"
              />
            </div>
          ) : null}
          {!reorder && list.length > 1 ? (
            <p className="m-0 flex items-start gap-2 text-m3-body-small text-on-surface-variant" data-testid="reorder-off">
              <EntIcon name="info" size={18} className="mt-0.5" />
              <span>{t('adminCatalog.filters.reorderOff')}</span>
            </p>
          ) : null}
          <DishList
            layout={cards ? 'cards' : 'table'}
            groups={view.groups}
            menuOrder={menuOrder}
            totals={totals}
            filtering={filtering}
            reorder={reorder}
            isOpen={isOpen}
            onToggleSection={(id) => changeUi((o) => ({ open: { ...o, [id]: !isOpen(id) } }))}
            limitOf={limitOf}
            onShowMore={(id) => changeUi((_o, l) => ({ limit: { ...l, [id]: limitOf(id) + PAGE_SIZE } }))}
            selected={selected}
            onSelectGroup={(items, checked) =>
              setSelected((prev) => {
                const next = new Set(prev);
                for (const item of items) {
                  if (checked) next.add(item.id);
                  else next.delete(item.id);
                }
                return next;
              })
            }
            onMoveCategory={(category, delta) => void moveCategory(category, delta)}
            onDuplicate={duplicate}
            onDelete={askDeleteDish}
            handlers={handlers}
          />
        </div>
      ) : null}

      {selectedIds.length > 0 ? <BulkBar count={selectedIds.length} categories={list} busy={bulkBusy} onAction={(action) => void runBulk(action)} onClear={() => setSelected(new Set())} /> : null}

      {/* Spoken, not shown: what a move, a price change or a filter did. */}
      <p className="sr-only" role="status" aria-live="polite" data-testid="announcer">
        {announcement}
      </p>

      <CategoryManagerDialog
        open={managerOpen}
        categories={list}
        onClose={() => setManagerOpen(false)}
        onAdd={() => categoryEditor.show({ category: null })}
        onRename={(category) => categoryEditor.show({ category })}
        onDelete={askDeleteCategory}
        onMove={(category, delta) => moveCategory(category, delta, false)}
      />

      {categoryEditor.target ? (
        <CategoryEditorDialog key={categoryEditor.version} open={categoryEditor.open} category={categoryEditor.target.category} onClose={categoryEditor.hide} onSave={saveCategory} autoTranslate={translation.enabled} chooseIcon />
      ) : null}

      {categoryDelete.target ? (
        <ConfirmDialog
          open={categoryDelete.open}
          title={t('adminCatalog.category.deleteTitle', { name: nameOf(categoryDelete.target.name) })}
          body={doomedBody}
          busy={busy}
          error={deleteFailed ? t('adminCatalog.shared.saveError') : null}
          onConfirm={() => void removeCategory()}
          onCancel={categoryDelete.hide}
        />
      ) : null}

      {/* The dish and import dialogs leave the page when they close. A closed one that stays mounted stops the next dialog stacked over
          the categories dialog from closing (its fade-out never starts), so these two are not kept. */}
      {dishEditor.target && dishEditor.open ? (
        <DishEditorDialog
          key={dishEditor.version}
          open={dishEditor.open}
          item={dishEditor.target.item}
          copyOf={dishEditor.target.copyOf}
          categories={list}
          defaultCategoryId={defaultCategoryId}
          onClose={dishEditor.hide}
          onSave={saveDish}
          onDelete={() => dishEditor.target?.item && askDeleteDish(dishEditor.target.item)}
          onCreateCategory={createCategoryForDish}
          onCopyOptions={copyOptions}
          onCreateDish={createDishForCombo}
          autoTranslate={translation.enabled}
        />
      ) : null}

      {deleteBlocked.target ? (
        <DeleteBlockedDialog open={deleteBlocked.open} title={deleteBlocked.target.title} body={deleteBlocked.target.body} parts={deleteBlocked.target.parts} locale={locale} onClose={deleteBlocked.hide} />
      ) : null}

      {dishDelete.target ? (
        <ConfirmDialog
          open={dishDelete.open}
          title={t('adminCatalog.dish.deleteTitle', { name: nameOf(dishDelete.target.name) })}
          body={t('adminCatalog.dish.deleteBody')}
          busy={busy}
          error={deleteFailed ? t('adminCatalog.shared.saveError') : null}
          onConfirm={() => void removeDish()}
          onCancel={dishDelete.hide}
        />
      ) : null}

      {bulkDelete.target ? (
        <ConfirmDialog
          open={bulkDelete.open}
          title={t('adminCatalog.bulk.deleteTitle', { dishes: dishesText(bulkDelete.target.length) })}
          body={t('adminCatalog.bulk.deleteBody')}
          busy={busy}
          error={deleteFailed ? t('adminCatalog.shared.saveError') : null}
          onConfirm={() => void removeSelected()}
          onCancel={bulkDelete.hide}
        />
      ) : null}

      {importer.target && importer.open ? (
        <ImportDialog
          key={importer.version}
          open={importer.open}
          onClose={importer.hide}
          importRows={(rows) => admin.menu.importRows(restaurant, rows)}
          onImported={(summary) => {
            void reload();
            show(t('adminCatalog.import.doneSnack', { added: number(summary.created), updated: number(summary.updated) }));
          }}
        />
      ) : null}

      {snackbar}
    </AdminPage>
  );
}
