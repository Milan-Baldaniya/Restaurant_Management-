// The back office for live restaurants, over the real tables and functions. Plain reads and writes (menu, offers, settings) go
// straight to the tables, where row-level security lets only a restaurant's owners and managers through; everything that must be
// atomic or secret (team changes, table QR secrets, imports, the dashboard) is a database function. A failed rule comes back as a
// short stable code ("last-owner", "gst-invalid") that the screens turn into the person's language.
import { BRAND_SEED, isSeedHex } from '@/design-system/theme/seed-presets';
import { LOCALES, type LocalizedText } from '@/i18n/types';
import { hostLibraryPicture } from '@/lib/food-library/host-picture';
import { keyOfLibraryPath } from '@/lib/food-library/library-image';
import { isCategoryIcon } from '@/lib/menu/category-icons';
import { normalizeGoogleReviewLink } from '@/lib/reviews/google-link';
import { isMapsShareLink } from '@/lib/reviews/google-place';
import { makeThumbBlob } from '@/lib/media/make-thumb';
import { thumbPathOf } from '@/lib/media/thumb';
import { DISH_BADGES } from '@/lib/menu/options';
import { supabase } from '@/lib/supabase/client';
import type {
  AdminOverview, AdminReview, AdminService, AdminTable, AuditEntry, DishBadge, Invoice, InvoicePage, ItemOptionGroup, MenuBulkPatch, MenuCategory, MenuImportResult, MenuItem, Offer, OrderFilters, OrderPage,
  RestaurantInfo, RestaurantSettings, ReviewDraft, StaffCredentials, StaffInvite, StaffMember, TranslationStates, TranslationStatus,
} from '../types';
import { aggregateStates, type StateRow } from '@/lib/translate/states';
import { offerRuleFields, offerRuleFieldsOfRow, ruleColumns } from '../offer-fields';
import { toOrder } from './guest-mappers';
import { callRpc, ServiceError, unwrap } from './rpc';
import { kickRevalidate } from './revalidate';
import { RESTAURANT_COLUMNS, toSettings, type RestaurantRow } from './restaurant';

// ── Translations ──────────────────────────────────────────────────────────────────────────────────────────────────────
// The English text is the column itself; every other language lives in `translations` as { hi: { name, description }, gu: {...}, mr: {...} }.
// The screens edit Hindi and Gujarati; a language they do not show (one a restaurant added) is kept exactly as stored. What the owner
// leaves empty is filled in by the translation worker (see supabase/migrations/20261205120000_auto_translation.sql).
const TRANSLATED = ['hi', 'gu'] as const;
type Translations = Record<string, Record<string, string>>;

function readLocalized(base: string | null, translations: Translations | null, field: string): LocalizedText {
  const text: LocalizedText = { en: base ?? '' };
  for (const locale of TRANSLATED) {
    const value = translations?.[locale]?.[field];
    if (typeof value === 'string' && value.trim()) text[locale] = value;
  }
  return text;
}

/**
 * `{ hi: { name, description }, gu: {...} }` from the languages the person filled in; an empty language is simply absent (the worker
 * then fills it). Languages the screens do not edit are carried over from `existing`.
 */
function writeTranslations(fields: Record<string, LocalizedText>, existing?: Translations | null): Translations {
  const out: Translations = {};
  for (const [locale, value] of Object.entries(existing ?? {})) if (!(TRANSLATED as readonly string[]).includes(locale)) out[locale] = value;
  for (const locale of TRANSLATED) {
    const entry: Record<string, string> = {};
    for (const [field, text] of Object.entries(fields)) {
      const value = text[locale]?.trim();
      if (value) entry[field] = value;
    }
    if (Object.keys(entry).length > 0) out[locale] = entry;
  }
  return out;
}

const english = (text: LocalizedText | undefined) => (text?.en ?? '').trim();
/** True when the text is written in at least one language: the others are made from it. */
const hasAnyText = (text: LocalizedText | undefined) => Object.values(text ?? {}).some((value) => (value ?? '').trim() !== '');

/** Tells the server to translate what is waiting. Never awaited and never fails a save: the text is saved either way. */
function kickTranslation(restaurantId: string, retry = false): void {
  if (typeof window === 'undefined') return;
  void fetch('/api/admin/translate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ restaurantId, retry }),
    keepalive: true,
  }).catch(() => undefined);
}

/** Where each language of each saved text stands, keyed `"menu_item:<id>"`. Reads in pages of 1000 (the most the API returns at once). */
async function loadStates(restaurantId: string, ids?: string[]): Promise<Map<string, TranslationStates>> {
  const rows: StateRow[] = [];
  for (let from = 0; ; from += 1000) {
    let query = supabase.from('content_translations').select('entity, entity_id, field, locale, origin, status').eq('restaurant_id', restaurantId).order('entity_id').range(from, from + 999);
    if (ids) query = query.in('entity_id', ids);
    const page = (unwrap(await query) ?? []) as StateRow[];
    rows.push(...page);
    if (page.length < 1000) break;
  }
  return aggregateStates(rows) as Map<string, TranslationStates>;
}

async function translationStatus(restaurant: RestaurantInfo, retry: boolean): Promise<TranslationStatus> {
  try {
    const response = retry
      ? await fetch('/api/admin/translate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ restaurantId: restaurant.id, retry: true }) })
      : await fetch(`/api/admin/translate?restaurantId=${encodeURIComponent(restaurant.id)}`);
    if (!response.ok) return { enabled: false, pending: 0, failed: 0 };
    const json = (await response.json()) as { enabled?: boolean; counts?: Record<string, number> };
    return { enabled: json.enabled === true, pending: (json.counts?.pending ?? 0) + (json.counts?.working ?? 0), failed: json.counts?.failed ?? 0 };
  } catch {
    return { enabled: false, pending: 0, failed: 0 };
  }
}

const translation: AdminService['translation'] = {
  status: (restaurant) => translationStatus(restaurant, false),
  fillMissing: (restaurant) => translationStatus(restaurant, true),
};

// ── Images: the editors hand over a resized data URL; the database stores a short public link to a file in storage ────
const EXTENSION: Record<string, string> = { 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg' };

/**
 * The restaurant's own copy of a ready-made picture (docs/12-food-image-library.md, decision M-12): `<restaurantId>/library/KEY.webp`, one file per picture. The rules
 * (a plain upload to a fixed path, "already there" counts as done) are in src/lib/food-library/host-picture.ts; this only connects them to the browser and storage.
 */
async function hostLibraryImage(restaurantId: string, key: string): Promise<string> {
  try {
    return await hostLibraryPicture(restaurantId, key, {
      fetchFile: (path) => fetch(path),
      upload: async (path, file, options) => ({ error: (await supabase.storage.from('media').upload(path, file, options)).error }),
      publicUrl: (path) => supabase.storage.from('media').getPublicUrl(path).data.publicUrl,
      thumbs: true,
    });
  } catch (error) {
    const failure = error as { message?: string; code?: string | null };
    throw new ServiceError(failure.message ?? 'library-image-failed', failure.code ?? null);
  }
}

async function hostImage(restaurantId: string, url: string | null | undefined, folder: 'dishes' | 'logo'): Promise<string | null> {
  if (!url) return null;
  // A ready-made picture chosen in the dish editor is still the app's own path: the restaurant gets its own copy and the dish stores that https address.
  const libraryKey = folder === 'dishes' ? keyOfLibraryPath(url) : null;
  if (libraryKey) return hostLibraryImage(restaurantId, libraryKey);
  if (!url.startsWith('data:')) return url;
  const blob = await (await fetch(url)).blob();
  const extension = EXTENSION[blob.type];
  if (!extension) throw new ServiceError('image-type', null);
  const path = `${restaurantId}/${folder}/${window.crypto.randomUUID()}.${extension}`;
  // Speed program, G3: the smaller file of the same picture (src/lib/media/thumb.ts) is made while the original uploads and stored next to it. It never fails the save.
  const rule = thumbPathOf(path);
  const thumb = rule ? makeThumbBlob(blob, rule.width) : Promise.resolve(null);
  const { error } = await supabase.storage.from('media').upload(path, blob, { contentType: blob.type, cacheControl: '31536000' });
  if (error) throw new ServiceError(/size|exceed/i.test(error.message) ? 'image-too-large' : error.message, null);
  const small = rule ? await thumb : null;
  if (rule && small) {
    try {
      await supabase.storage.from('media').upload(rule.path, small, { contentType: 'image/webp', cacheControl: '31536000' });
    } catch {
      // The guest menu falls back to the original.
    }
  }
  return supabase.storage.from('media').getPublicUrl(path).data.publicUrl;
}

// ── Sizes, extras and tags ────────────────────────────────────────────────────────────────────────────────────────────
// `menu_items.options` is a JSON array of groups and `menu_items.badges` a text array (docs/menu/CONTRACT.md, section 2). The stored JSON
// key for a pre-selected choice is `default`; the TypeScript field is `isDefault`. The database's own checks (`menu_items_options_valid`,
// `menu_items_badges_valid`) are the rules, so nothing is re-validated here: a refusal comes back as the constraint's name and the
// screen explains it. What is sent is always a well-formed array, never null or a string. A combo part keeps its `itemId` and `qty` through a read and a write
// (a price edit sends the whole dish: a link dropped here would silently unmake a combo); the `links_guard` trigger answers `menu-link-*` for a bad link.

/** A stored name as the screens hold it: only the languages the screens edit, English always present. */
function readName(raw: unknown): LocalizedText {
  const out: LocalizedText = { en: '' };
  if (raw && typeof raw === 'object') {
    for (const locale of LOCALES) {
      const value = (raw as Record<string, unknown>)[locale];
      if (typeof value === 'string' && (locale === 'en' || value.trim())) out[locale] = value;
    }
  }
  return out;
}

function readOptions(raw: unknown): ItemOptionGroup[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(
    (group: any): ItemOptionGroup => ({
      id: String(group?.id ?? ''),
      name: readName(group?.name),
      kind: group?.kind === 'multi' ? 'multi' : 'single',
      min: Number(group?.min ?? 0),
      max: Number(group?.max ?? 1),
      choices: (Array.isArray(group?.choices) ? group.choices : []).map((choice: any) => ({
        id: String(choice?.id ?? ''),
        name: readName(choice?.name),
        delta: Number(choice?.delta ?? 0),
        available: choice?.available !== false,
        ...(choice?.default === true ? { isDefault: true } : {}),
        // A combo part (docs/menu/combo-spec.md): the link to a dish of the restaurant and how many of it. Read raw: `name` stays the cache, the editor looks the dish up for its live name.
        ...(typeof choice?.itemId === 'string' && choice.itemId !== '' ? { itemId: choice.itemId } : {}),
        ...(typeof choice?.itemId === 'string' && choice.itemId !== '' && Number.isInteger(choice?.qty) ? { qty: Number(choice.qty) } : {}),
      })),
    }),
  );
}

/** Names with the languages the screens edit, trimmed and with the empty ones left out (English stays, even when empty, so the database says no). */
function writeName(name: LocalizedText | undefined): LocalizedText {
  const out: LocalizedText = { en: (name?.en ?? '').trim() };
  for (const locale of TRANSLATED) {
    const value = name?.[locale]?.trim();
    if (value) out[locale] = value;
  }
  return out;
}

function writeOptions(groups: ItemOptionGroup[] | undefined): unknown[] {
  if (!Array.isArray(groups)) return [];
  return groups.map((group) => ({
    id: group.id,
    name: writeName(group.name),
    kind: group.kind,
    min: group.min,
    max: group.max,
    choices: (group.choices ?? []).map((choice) => ({
      id: choice.id,
      name: writeName(choice.name),
      delta: choice.delta,
      available: choice.available,
      ...(choice.isDefault ? { default: true } : {}),
      // The link and the count of a combo part, under the keys the database reads (`itemId`, `qty`); a count of 1 is simply not stored.
      ...(typeof choice.itemId === 'string' && choice.itemId !== '' ? { itemId: choice.itemId } : {}),
      ...(typeof choice.itemId === 'string' && choice.itemId !== '' && choice.qty !== undefined && choice.qty !== 1 ? { qty: choice.qty } : {}),
    })),
  }));
}

/** The tags a dish may carry, in the order they were chosen, once each. A value this app does not know is dropped on read. */
const readBadges = (raw: unknown): DishBadge[] => (Array.isArray(raw) ? [...new Set(raw.filter((value): value is DishBadge => (DISH_BADGES as readonly unknown[]).includes(value)))] : []);
const writeBadges = (badges: DishBadge[] | undefined): DishBadge[] => (Array.isArray(badges) ? [...new Set(badges)] : []);

// ── Menu ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
const ITEM_COLUMNS = 'id, category_id, name, description, price, image_url, dietary, is_available, is_listed, is_popular, spice_level, prep_minutes, sort_order, translations, options, badges';
const CATEGORY_SELECT = `id, name, sort_order, icon, translations, menu_items ( ${ITEM_COLUMNS} )`;

function toItem(row: any, states?: Map<string, TranslationStates>): MenuItem {
  return {
    id: row.id,
    categoryId: row.category_id,
    name: readLocalized(row.name, row.translations, 'name'),
    description: readLocalized(row.description, row.translations, 'description'),
    price: Number(row.price),
    options: readOptions(row.options),
    badges: readBadges(row.badges),
    imageUrl: row.image_url ?? null,
    dietary: row.dietary ?? null,
    isAvailable: row.is_available !== false,
    // The admin reads the table itself, so a dish kept off the guest menu is here too; only a false column says "not on the menu".
    isListed: row.is_listed !== false,
    isPopular: row.is_popular === true,
    spiceLevel: row.spice_level ?? null,
    prepMinutes: row.prep_minutes ?? null,
    translationState: states?.get(`menu_item:${row.id}`),
  };
}

function toCategory(row: any, states?: Map<string, TranslationStates>): MenuCategory {
  const items = [...(row.menu_items ?? [])].sort((a: any, b: any) => a.sort_order - b.sort_order);
  return {
    id: row.id,
    name: readLocalized(row.name, row.translations, 'name'),
    sortOrder: row.sort_order,
    // The owner's icon for the guest tabs; null is "Automatic" (chosen from the name). Which names are real icons is the app's business: `categoryIconOf` ignores an unknown one.
    icon: typeof row.icon === 'string' ? row.icon : null,
    items: items.map((item: any) => toItem(item, states)),
    translationState: states?.get(`category:${row.id}`),
  };
}

/**
 * The `icon` column for a category save: nothing at all when the caller does not mention the icon (a rename from the dish form, an old screen: the stored one stays),
 * null for "Automatic", otherwise a name from the picker's list. The database only checks the shape; the list is checked here, like the demo does.
 */
function iconValues(icon: string | null | undefined): { icon?: string | null } {
  if (icon === undefined) return {};
  if (icon !== null && !isCategoryIcon(icon)) throw new ServiceError('icon-invalid');
  return { icon };
}

async function listMenu(restaurant: RestaurantInfo): Promise<MenuCategory[]> {
  const [rows, states] = await Promise.all([
    supabase.from('categories').select(CATEGORY_SELECT).eq('restaurant_id', restaurant.id).order('sort_order'),
    loadStates(restaurant.id).catch(() => undefined),
  ]);
  return (unwrap(rows) as any[]).map((row) => toCategory(row, states));
}

async function nextSortOrder(table: 'categories' | 'menu_items', scope: Record<string, string>): Promise<number> {
  let query = supabase.from(table).select('sort_order').order('sort_order', { ascending: false }).limit(1);
  for (const [column, value] of Object.entries(scope)) query = query.eq(column, value);
  const rows = unwrap(await query) as { sort_order: number }[];
  return (rows[0]?.sort_order ?? 0) + 1;
}

const menu: AdminService['menu'] = {
  list: listMenu,

  // `icon` (new): undefined keeps what is stored, null is "Automatic", a name from CATEGORY_ICONS sets it. The type is the interface's plus `icon`, until types.ts says it.
  async saveCategory(restaurant, category: Pick<MenuCategory, 'id' | 'name' | 'icon'> & { sortOrder?: number }) {
    // Written in any one language is enough: an empty English name is filled in by the database (and later translated).
    if (!hasAnyText(category.name)) throw new ServiceError('name-required');
    const name = english(category.name);
    const icon = iconValues(category.icon);

    let id = category.id;
    if (id) {
      const before = unwrap(await supabase.from('categories').select('translations').eq('id', id).eq('restaurant_id', restaurant.id).single()) as { translations: Translations };
      const values = { name, ...icon, translations: writeTranslations({ name: category.name }, before.translations) };
      unwrap(await supabase.from('categories').update(values).eq('id', id).eq('restaurant_id', restaurant.id));
    } else {
      const values = { name, ...icon, translations: writeTranslations({ name: category.name }) };
      const created = unwrap(
        await supabase.from('categories').insert({ ...values, restaurant_id: restaurant.id, sort_order: await nextSortOrder('categories', { restaurant_id: restaurant.id }) }).select('id').single(),
      ) as { id: string };
      id = created.id;
    }
    kickTranslation(restaurant.id);

    if (category.sortOrder !== undefined) {
      // `sortOrder` is the position the category should take (1 is first).
      const ids = ((await listMenu(restaurant)).map((c) => c.id)).filter((existing) => existing !== id);
      ids.splice(Math.min(Math.max(category.sortOrder - 1, 0), ids.length), 0, id);
      await callRpc('categories_reorder', { p_restaurant: restaurant.id, p_ids: ids });
    }
    kickRevalidate(restaurant.id);
    const saved = unwrap(await supabase.from('categories').select(CATEGORY_SELECT).eq('id', id).single()) as any;
    const states = await loadStates(restaurant.id, [id, ...(saved.menu_items ?? []).map((item: any) => item.id)]).catch(() => undefined);
    return toCategory(saved, states);
  },

  async deleteCategory(restaurant, categoryId) {
    unwrap(await supabase.from('categories').delete().eq('id', categoryId).eq('restaurant_id', restaurant.id));
    kickRevalidate(restaurant.id);
  },

  async saveItem(restaurant, item) {
    // Written in any one language is enough: an empty English name is filled in by the database (and later translated).
    if (!hasAnyText(item.name)) throw new ServiceError('name-required');
    if (!Number.isFinite(item.price) || item.price <= 0) throw new ServiceError('price-invalid');

    const values = {
      category_id: item.categoryId,
      name: english(item.name),
      description: english(item.description) || null,
      price: Math.round(item.price * 100) / 100,
      image_url: await hostImage(restaurant.id, item.imageUrl, 'dishes'),
      dietary: item.dietary ?? null,
      is_available: item.isAvailable,
      // Only written when the caller says: a caller that does not know the field (an old screen) must not put a hidden dish back on the menu. A new row defaults to true in the database.
      ...(item.isListed !== undefined ? { is_listed: item.isListed } : {}),
      is_popular: item.isPopular,
      spice_level: item.spiceLevel ?? null,
      prep_minutes: item.prepMinutes ?? null,
      // Always arrays: a caller that has no options (an import row, an old screen) sends `[]`, never null.
      options: writeOptions(item.options),
      badges: writeBadges(item.badges),
    };
    const fields = { name: item.name, description: item.description };

    let saved: any;
    if (item.id) {
      // A dish moved to another category goes to the end of that category.
      const before = unwrap(await supabase.from('menu_items').select('category_id, translations').eq('id', item.id).eq('restaurant_id', restaurant.id).single()) as { category_id: string; translations: Translations };
      const moved = before.category_id !== item.categoryId ? { sort_order: await nextSortOrder('menu_items', { category_id: item.categoryId }) } : {};
      saved = unwrap(
        await supabase.from('menu_items').update({ ...values, ...moved, translations: writeTranslations(fields, before.translations) }).eq('id', item.id).eq('restaurant_id', restaurant.id).select(ITEM_COLUMNS).single(),
      );
    } else {
      saved = unwrap(
        await supabase.from('menu_items').insert({ ...values, translations: writeTranslations(fields), restaurant_id: restaurant.id, sort_order: await nextSortOrder('menu_items', { category_id: item.categoryId }) }).select(ITEM_COLUMNS).single(),
      );
    }
    kickTranslation(restaurant.id);
    kickRevalidate(restaurant.id);
    const states = await loadStates(restaurant.id, [saved.id]).catch(() => undefined);
    return toItem(saved, states);
  },

  async deleteItem(restaurant, itemId) {
    unwrap(await supabase.from('menu_items').delete().eq('id', itemId).eq('restaurant_id', restaurant.id));
    kickRevalidate(restaurant.id);
  },

  async reorderCategories(restaurant, categoryIds) {
    await callRpc('categories_reorder', { p_restaurant: restaurant.id, p_ids: categoryIds });
    kickRevalidate(restaurant.id);
  },

  async reorderItems(restaurant, categoryId, itemIds) {
    await callRpc('items_reorder', { p_restaurant: restaurant.id, p_category: categoryId, p_ids: itemIds });
    kickRevalidate(restaurant.id);
  },

  // `patch` may carry options and badges too: copying sizes and extras to many dishes is one update, like every other bulk change.
  async bulkUpdate(restaurant, itemIds, patch: MenuBulkPatch) {
    if (itemIds.length === 0) return;
    const values: Record<string, unknown> = {};
    if (patch.isAvailable !== undefined) values.is_available = patch.isAvailable;
    if (patch.isPopular !== undefined) values.is_popular = patch.isPopular;
    if (patch.categoryId !== undefined) values.category_id = patch.categoryId;
    if (patch.options !== undefined) values.options = writeOptions(patch.options);
    if (patch.badges !== undefined) values.badges = writeBadges(patch.badges);
    if (Object.keys(values).length === 0) return;
    unwrap(await supabase.from('menu_items').update(values).in('id', itemIds).eq('restaurant_id', restaurant.id));
    kickRevalidate(restaurant.id);
  },

  async bulkDelete(restaurant, itemIds) {
    if (itemIds.length === 0) return;
    unwrap(await supabase.from('menu_items').delete().in('id', itemIds).eq('restaurant_id', restaurant.id));
    kickRevalidate(restaurant.id);
  },

  async importRows(restaurant, rows): Promise<MenuImportResult> {
    const result = await callRpc<MenuImportResult>('menu_import', { p_restaurant: restaurant.id, p_rows: rows });
    kickTranslation(restaurant.id);
    kickRevalidate(restaurant.id);
    return result;
  },
};

// ── Offers ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const OFFER_CODE = /^[A-Z0-9]{4,16}$/;

function toOffer(row: any, states?: Map<string, TranslationStates>): Offer {
  const rule = offerRuleFieldsOfRow(row);
  return {
    translationState: states?.get(`offer:${row.id}`),
    code: row.code,
    title: readLocalized(row.title, row.translations, 'title'),
    description: readLocalized(row.description, row.translations, 'description'),
    percentOff: Number(row.percent_off),
    minSubtotal: Number(row.min_subtotal),
    maxDiscount: row.max_discount === null ? null : Number(row.max_discount),
    // Percent or buy X get Y, what it counts and whether it applies by itself (the columns of migration 20261210120000); `created_at` is the database's alone.
    kind: rule.kind,
    buyQty: rule.buyQty,
    getQty: rule.getQty,
    scope: rule.scope,
    autoApply: rule.autoApply,
    ...(typeof row.created_at === 'string' ? { createdAt: row.created_at } : {}),
    isActive: row.is_active,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    maxRedemptions: row.max_redemptions,
    redeemedCount: row.redeemed_count,
  };
}

async function listOffers(restaurant: RestaurantInfo): Promise<Offer[]> {
  const [rows, states] = await Promise.all([
    supabase.from('offers').select('*').eq('restaurant_id', restaurant.id).order('created_at'),
    loadStates(restaurant.id).catch(() => undefined),
  ]);
  return (unwrap(rows) as any[]).map((row) => toOffer(row, states));
}

const offers: AdminService['offers'] = {
  list: listOffers,

  async save(restaurant, offer, previousCode) {
    const code = offer.code.trim().toUpperCase();
    if (!OFFER_CODE.test(code)) throw new Error('An offer code is 4 to 16 letters or digits (A to Z, 0 to 9).');
    // Written in any one language is enough: an empty English title is filled in by the database (and later translated).
    if (!hasAnyText(offer.title)) throw new Error('An offer needs a title.');
    const title = english(offer.title);
    if (!Number.isFinite(offer.percentOff) || offer.percentOff < 1 || offer.percentOff > 100) throw new Error('Percent off must be from 1 to 100.');
    if (!Number.isFinite(offer.minSubtotal) || offer.minSubtotal < 0) throw new Error('The minimum order cannot be negative.');
    if (offer.maxDiscount !== null && !(offer.maxDiscount > 0)) throw new Error('The maximum discount must be above zero, or left out.');

    const previous = previousCode === undefined ? undefined : previousCode.trim().toUpperCase();
    // The saved row, for what the caller leaves out: the languages the screens do not edit, and the rule fields (a caller that does not know them keeps them).
    const stored =
      previous === undefined
        ? null
        : ((await supabase.from('offers').select('translations, kind, buy_qty, get_qty, scope_kind, scope_category_id, scope_item_ids, auto_apply').eq('restaurant_id', restaurant.id).eq('code', previous).maybeSingle()).data as
            | ({ translations: Translations | null } & Record<string, unknown>)
            | null);
    const existing = stored?.translations ?? null;
    // Refused here, in a short code, before the database's own checks (`offers_kind`, `offers_buy_get_qty`, `offers_scope`) would refuse the same thing.
    const rule = offerRuleFields(offer, stored ? offerRuleFieldsOfRow(stored) : null);

    const values = {
      code,
      title,
      description: english(offer.description),
      translations: writeTranslations({ title: offer.title, description: offer.description }, existing),
      percent_off: offer.percentOff,
      min_subtotal: offer.minSubtotal,
      max_discount: offer.maxDiscount,
      ...ruleColumns(rule),
      ...(offer.isActive !== undefined ? { is_active: offer.isActive } : {}),
      ...(offer.startsAt !== undefined ? { starts_at: offer.startsAt } : {}),
      ...(offer.endsAt !== undefined ? { ends_at: offer.endsAt } : {}),
      ...(offer.maxRedemptions !== undefined ? { max_redemptions: offer.maxRedemptions } : {}),
    };

    const result =
      previous === undefined
        ? await supabase.from('offers').insert({ ...values, restaurant_id: restaurant.id })
        : await supabase.from('offers').update(values).eq('restaurant_id', restaurant.id).eq('code', previous);
    if (result.error) {
      if (result.error.code === '23505') throw new Error(`The code ${code} is already used by another offer.`);
      if (result.error.message.includes('offers_window')) throw new Error('The offer must end after it starts.');
      throw new ServiceError(result.error.message, result.error.code ?? null);
    }
    kickTranslation(restaurant.id);
    kickRevalidate(restaurant.id);
    return listOffers(restaurant);
  },

  async delete(restaurant, code) {
    unwrap(await supabase.from('offers').delete().eq('restaurant_id', restaurant.id).eq('code', code.trim().toUpperCase()));
    kickRevalidate(restaurant.id);
    return listOffers(restaurant);
  },
};

// ── Tables ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const tables: AdminService['tables'] = {
  list: (restaurant) => callRpc<AdminTable[]>('tables_list', { p_restaurant: restaurant.id }),
  add: (restaurant) => callRpc<AdminTable[]>('tables_add', { p_restaurant: restaurant.id }),
  delete: (restaurant, number) => callRpc<AdminTable[]>('tables_delete', { p_restaurant: restaurant.id, p_number: number }),
  setActive: (restaurant, number, isActive) => callRpc<AdminTable[]>('tables_set_active', { p_restaurant: restaurant.id, p_number: number, p_active: isActive }),
  rotate: (restaurant, number) => callRpc<AdminTable[]>('tables_rotate', { p_restaurant: restaurant.id, p_number: number }),
  setLabel: (restaurant, number, label) => callRpc<AdminTable[]>('tables_set_label', { p_restaurant: restaurant.id, p_number: number, p_label: label }),
};

// ── Team ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Creating an account needs the server's own key, so inviting goes through a route on this app's server, which first checks, as
// the signed-in person, that they may invite this role.
async function staffRoute<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const json = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) throw new ServiceError(json.error ?? 'unknown', String(response.status));
  return json;
}

const staff: AdminService['staff'] = {
  list: (restaurant) => callRpc<StaffMember[]>('staff_list', { p_restaurant: restaurant.id }),
  invite: (restaurant, input) => staffRoute<StaffInvite>('/api/admin/staff/invite', { restaurantId: restaurant.id, ...input }),
  async resetPassword(restaurant, id) {
    return (await staffRoute<{ credentials: StaffCredentials | null }>('/api/admin/staff/reset-password', { restaurantId: restaurant.id, memberId: id })).credentials;
  },
  setRole: (restaurant, id, role) => callRpc<StaffMember[]>('staff_change', { p_restaurant: restaurant.id, p_id: id, p_role: role }),
  setActive: (restaurant, id, isActive) => callRpc<StaffMember[]>('staff_change', { p_restaurant: restaurant.id, p_id: id, p_active: isActive }),
};

// ── Settings ──────────────────────────────────────────────────────────────────────────────────────────────────────────
// The database's own constraints are the rules; this maps the one that failed to the code the settings screen explains.
const SETTINGS_ERRORS: [string, string][] = [
  ['restaurants_name_length', 'name-required'],
  ['restaurants_tax_rate', 'gst-invalid'],
  ['restaurants_brand_seed_hex', 'colour-invalid'],
  ['restaurants_locales', 'languages-invalid'],
  ['restaurants_currency_code', 'currency-invalid'],
  ['restaurants_gstin_check', 'gstin-invalid'],
  ['restaurants_pincode_check', 'pincode-invalid'],
  ['restaurants_fssai_number_check', 'fssai-invalid'],
  ['restaurants_invoice_prefix_check', 'invoice-prefix-invalid'],
  ['restaurants_google_review_url_check', 'google-link-invalid'],
  ['timezone-invalid', 'timezone-invalid'],
];

const settings: AdminService['settings'] = {
  async get(restaurant) {
    return toSettings(unwrap(await supabase.from('restaurants').select(RESTAURANT_COLUMNS).eq('id', restaurant.id).single()) as RestaurantRow);
  },

  async save(restaurant, next: RestaurantSettings) {
    // The default colour is stored as "no colour", so the app default can change for everyone who never picked one.
    const brandSeed = next.brandSeed && isSeedHex(next.brandSeed) && next.brandSeed.toUpperCase() !== BRAND_SEED.toUpperCase() ? next.brandSeed.toUpperCase() : null;
    if (next.brandSeed && !isSeedHex(next.brandSeed)) throw new ServiceError('colour-invalid');
    if (!next.enabledLocales.includes('en') || !next.enabledLocales.includes(next.defaultLocale) || next.enabledLocales.some((l) => !LOCALES.includes(l))) {
      throw new ServiceError('languages-invalid');
    }
    const googleLink = normalizeGoogleReviewLink(next.googleReviewUrl ?? '');
    if (!googleLink.ok) throw new ServiceError('google-link-invalid');
    // A Google Maps Share link only opens the place on Maps. The server follows it to the business and answers with Google's own write-a-review link, which opens the
    // review form directly. If it cannot (Google did not answer, the link names no business) the pasted link is kept as it is: it still works, one step longer.
    let googleUrl = googleLink.url;
    if (googleUrl && isMapsShareLink(googleUrl)) {
      try {
        const response = await fetch('/api/admin/google-place', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ link: googleUrl }) });
        const found = response.ok ? ((await response.json()) as { url?: unknown }) : null;
        if (typeof found?.url === 'string') googleUrl = found.url;
      } catch {
        /* offline or blocked: keep what was pasted */
      }
    }
    const { error, data } = await supabase
      .from('restaurants')
      .update({
        name: next.name.trim(),
        logo_url: await hostImage(restaurant.id, next.logoUrl, 'logo'),
        brand_seed: brandSeed,
        currency: next.currency,
        tax_rate_bps: next.taxRateBps,
        enabled_locales: next.enabledLocales,
        default_locale: next.defaultLocale,
        timezone: next.timezone,
        require_table_token: next.requireTableToken,
        legal_name: next.legalName?.trim() || null,
        gstin: next.gstin?.trim().toUpperCase() || null,
        address_line: next.addressLine?.trim() || null,
        city: next.city?.trim() || null,
        state: next.state?.trim() || null,
        pincode: next.pincode?.trim() || null,
        fssai_number: next.fssaiNumber?.trim() || null,
        invoice_prefix: (next.invoicePrefix || 'INV').trim().toUpperCase(),
        google_review_url: googleUrl,
      })
      .eq('id', restaurant.id)
      .select(RESTAURANT_COLUMNS)
      .single();
    if (error) {
      const known = SETTINGS_ERRORS.find(([needle]) => error.message.includes(needle));
      throw new ServiceError(known ? known[1] : error.message, error.code ?? null);
    }
    kickRevalidate(restaurant.id);
    return toSettings(data as RestaurantRow);
  },
};

// ── Orders and activity ───────────────────────────────────────────────────────────────────────────────────────────────
/**
 * `admin_orders` and `admin_overview` build every order with `app.order_json`: each line carries its chosen `options` and its `menuItemId` (null once the dish is
 * deleted) and the order carries `offer`, the snapshot of the offer it got (null when none). `toOrder` (the guest side's mapper) makes sure a screen never meets
 * those as `undefined`, whatever an older function version sent.
 */
const orders: AdminService['orders'] = {
  search: async (restaurant, filters: OrderFilters) => {
    const page = await callRpc<OrderPage>('admin_orders', {
      p_restaurant: restaurant.id,
      p_filters: {
        status: filters.status,
        from: filters.from,
        to: filters.to,
        table: filters.table ?? undefined,
        payment: filters.payment ?? undefined,
        q: filters.query,
        limit: filters.limit,
        before: filters.before ?? undefined,
      },
    });
    return { ...page, orders: (Array.isArray(page.orders) ? page.orders : []).map(toOrder) };
  },
};

const invoices: AdminService['invoices'] = {
  search: (restaurant, filters) =>
    callRpc<InvoicePage>('invoice_search', {
      p_restaurant: restaurant.id,
      p_filters: { q: filters.query, status: filters.status, from: filters.from, to: filters.to, limit: filters.limit, before: filters.before ?? undefined },
    }),
  issue: (_restaurant, orderId, buyer) => callRpc<Invoice>('invoice_issue', { p_order: orderId, p_buyer: buyer ?? {} }),
  forOrder: (_restaurant, orderId) => callRpc<Invoice | null>('invoice_for_order', { p_order: orderId }),
  cancel: (_restaurant, invoiceId, reason) => callRpc<Invoice>('invoice_cancel', { p_invoice: invoiceId, p_reason: reason }),
};

// ── Reviews ───────────────────────────────────────────────────────────────────────────────────────────────────────────
// Guest rows arrive through guest_submit_review; the owner adds manual rows and edits them. The database refuses to change what a guest wrote
// (a guest row takes only the private note), so the screen can offer the same rule and the server still holds it.
const REVIEW_COLUMNS = 'id, rating, comment, guest_name, table_number, source, owner_note, reviewed_at, google_opened_at, google_posted_at';
const toReview = (row: any): AdminReview => ({
  id: String(row.id),
  rating: row.rating,
  comment: row.comment ?? null,
  guestName: row.guest_name ?? null,
  tableNumber: row.table_number ?? null,
  source: row.source === 'manual' ? 'manual' : 'guest',
  ownerNote: row.owner_note ?? null,
  reviewedAt: row.reviewed_at,
  googleOpenedAt: row.google_opened_at ?? null,
  googlePostedAt: row.google_posted_at ?? null,
});

function checkedReview(draft: ReviewDraft) {
  if (!Number.isInteger(draft.rating) || draft.rating < 1 || draft.rating > 5) throw new ServiceError('rating-invalid');
  if (draft.comment.trim().length > 500 || draft.ownerNote.trim().length > 500) throw new ServiceError('comment-too-long');
  if (draft.guestName.trim().length > 60) throw new ServiceError('name-too-long');
  const at = new Date(draft.reviewedAt);
  if (Number.isNaN(at.getTime()) || at.getTime() > Date.now() + 5 * 60_000) throw new ServiceError('date-invalid');
  return { comment: draft.comment.trim() || null, guest_name: draft.guestName.trim() || null, owner_note: draft.ownerNote.trim() || null, reviewed_at: at.toISOString() };
}

const reviews: AdminService['reviews'] = {
  async list(restaurant) {
    const rows = unwrap(await supabase.from('guest_reviews').select(REVIEW_COLUMNS).eq('restaurant_id', restaurant.id).order('reviewed_at', { ascending: false }).limit(500)) as any[];
    return rows.map(toReview);
  },

  async save(restaurant, draft) {
    const fields = checkedReview(draft);
    if (!draft.id) {
      const row = unwrap(await supabase.from('guest_reviews').insert({ restaurant_id: restaurant.id, source: 'manual', rating: draft.rating, ...fields }).select(REVIEW_COLUMNS).single());
      return toReview(row);
    }
    const stored = unwrap(await supabase.from('guest_reviews').select('source').eq('restaurant_id', restaurant.id).eq('id', draft.id).single()) as { source: string };
    const patch = stored.source === 'manual' ? { rating: draft.rating, ...fields } : { owner_note: fields.owner_note };
    const row = unwrap(await supabase.from('guest_reviews').update(patch).eq('restaurant_id', restaurant.id).eq('id', draft.id).select(REVIEW_COLUMNS).single());
    return toReview(row);
  },

  async delete(restaurant, id) {
    unwrap(await supabase.from('guest_reviews').delete().eq('restaurant_id', restaurant.id).eq('id', id));
  },
};

const audit: AdminService['audit'] = {
  async list(restaurant, options = {}) {
    let query = supabase
      .from('audit_log')
      .select('id, created_at, actor_email, action, entity, entity_id, changes')
      .eq('restaurant_id', restaurant.id)
      .order('created_at', { ascending: false })
      .limit(Math.min(Math.max(options.limit ?? 50, 1), 200));
    if (options.before) query = query.lt('created_at', options.before);
    return (unwrap(await query) as any[]).map(
      (row): AuditEntry => ({ id: String(row.id), at: row.created_at, actor: row.actor_email, action: row.action, entity: row.entity, entityId: row.entity_id, changes: row.changes ?? {} }),
    );
  },
};

const modules: AdminService['modules'] = {
  async list(restaurant) {
    const rows = unwrap(await supabase.from('restaurant_modules').select('module_key, is_enabled, sort_order, label').eq('restaurant_id', restaurant.id).order('sort_order')) as any[];
    return rows.map((r) => ({ key: r.module_key, isEnabled: r.is_enabled === true, sortOrder: r.sort_order, label: (r.label ?? {}) as LocalizedText }));
  },
};

export const liveAdmin: AdminService = {
  invoices,
  modules,
  overview: async (restaurant): Promise<AdminOverview> => {
    const overview = await callRpc<AdminOverview>('admin_overview', { p_restaurant: restaurant.id });
    return { ...overview, recent: (Array.isArray(overview.recent) ? overview.recent : []).map(toOrder) };
  },
  menu,
  offers,
  reviews,
  translation,
  tables,
  staff,
  settings,
  orders,
  audit,
};
