// The menu and offers parts of the demo admin service, over the shared demo database. A dish saved here shows in the guest menu
// on its next load, and an offer saved here can be applied in a guest cart. Every write builds new objects instead of editing the
// ones it read, so the seeded constants in demo-data.ts are never changed by an admin edit.
import { LOCALES, type LocalizedText } from '@/i18n/types';
import { isCategoryIcon } from '@/lib/menu/category-icons';
import { combosUsing, isCombo, linkedItemIds } from '@/lib/menu/links';
import { DISH_BADGES, MAX_BADGES, validateOptions } from '@/lib/menu/options';
import { offerRuleFields } from '../offer-fields';
import type { AdminService, DishBadge, ItemOptionGroup, MenuBulkPatch, MenuCategory, MenuImportResult, MenuImportRow, MenuItem, Offer } from '../types';
import { readDb, updateDb } from './db';
import { UNDATED } from './offers';

const OFFER_CODE = /^[A-Z0-9]{4,16}$/;

const bySortOrder = (a: MenuCategory, b: MenuCategory) => a.sortOrder - b.sortOrder;
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Trims every language and drops the empty ones, so a missing translation is a missing key and the guest falls back to English. */
function tidy(text: LocalizedText): LocalizedText {
  const out: LocalizedText = {};
  for (const locale of LOCALES) {
    const value = text[locale]?.trim();
    if (value) out[locale] = value;
  }
  return out;
}

/** The sizes and extras as the database would store them: names trimmed and without empty languages, `isDefault` only when it is true. */
function tidyOptions(groups: ItemOptionGroup[] | undefined): ItemOptionGroup[] {
  if (!Array.isArray(groups)) return [];
  return groups.map((group) => ({
    ...group,
    name: tidy(group.name ?? {}),
    choices: (group.choices ?? []).map(({ isDefault, ...choice }) => ({ ...choice, name: tidy(choice.name ?? {}), ...(isDefault ? { isDefault: true } : {}) })),
  }));
}

/**
 * What the database's `menu_items_options_valid` and `menu_items_badges_valid` checks say, with the live adapter's constraint-style codes. A linked choice names a dish by
 * its id (`validateOptions` accepts the demo's readable ids as well as a live uuid); which dish it is, is the business of `checkLinks`.
 */
function checkOptions(options: ItemOptionGroup[]) {
  if (validateOptions(options).length > 0) throw new Error('options-invalid');
}

/**
 * The `links_guard` trigger of the database, for one dish about to be written: a dish that other dishes link to cannot become a combo (`menu-link-used`), and every link must
 * be a dish of this menu (`menu-link-missing`) that is not the dish itself (`menu-link-self`) and is not a combo (`menu-link-nested`), in that order. `menu` is the menu as it
 * is BEFORE the write (a multi-row update checks each row against the menu as the statement found it).
 */
function checkLinks(menu: readonly MenuItem[], dishId: string, options: ItemOptionGroup[]) {
  const linked = linkedItemIds(options);
  if (linked.length === 0) return;
  if (dishId && combosUsing(menu, dishId).length > 0) throw new Error('menu-link-used');
  for (const id of linked) {
    if (id === dishId) throw new Error('menu-link-self');
    const dish = menu.find((other) => other.id === id);
    if (!dish) throw new Error('menu-link-missing');
    if (isCombo(dish)) throw new Error('menu-link-nested');
  }
}

function tidyBadges(badges: DishBadge[] | undefined): DishBadge[] {
  const unique = Array.isArray(badges) ? [...new Set(badges)] : [];
  if (unique.length > MAX_BADGES || unique.some((badge) => !DISH_BADGES.includes(badge))) throw new Error('badges-invalid');
  return unique;
}

function slugOf(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'item';
}

/** The English name plus a short random suffix, so two dishes with the same name still get different ids. */
function newId(prefix: string, englishName: string, taken: Set<string>): string {
  let id: string;
  do {
    id = `${prefix}${slugOf(englishName)}-${Math.random().toString(36).slice(2, 6)}`;
  } while (taken.has(id));
  return id;
}

/** Categories in their order, numbered 1..n with no gaps. */
function numbered(categories: MenuCategory[]): MenuCategory[] {
  return categories.map((c, index) => (c.sortOrder === index + 1 ? c : { ...c, sortOrder: index + 1 }));
}

const normaliseOfferCode = (code: string) => code.trim().toUpperCase();

/**
 * An offer as the live adapter lists it: every field always present (a stored percent offer has no buy and get counts, a scope or a creation time of its own, and
 * a seed offer has no switch, window or count of use), so a screen reads both adapters the same way. The stored record itself is not changed.
 */
export function asAdminOffer(offer: Offer): Offer {
  const buyGet = offer.kind === 'buy_get';
  return {
    ...offer,
    kind: buyGet ? 'buy_get' : 'percent',
    buyQty: buyGet ? (offer.buyQty ?? null) : null,
    getQty: buyGet ? (offer.getQty ?? null) : null,
    scope: buyGet ? (offer.scope ?? { type: 'all' }) : { type: 'all' },
    autoApply: offer.autoApply === true,
    createdAt: offer.createdAt ?? UNDATED,
    isActive: offer.isActive !== false,
    startsAt: offer.startsAt ?? null,
    endsAt: offer.endsAt ?? null,
    maxRedemptions: offer.maxRedemptions ?? null,
    redeemedCount: offer.redeemedCount ?? 0,
  };
}

/** An ISO time as the database stores it, or null for none. A string that is not a time is refused like any bad field. */
function instantOf(value: string | null | undefined): string | null {
  if (value === null || value === undefined || value === '') return null;
  const time = Date.parse(value);
  if (Number.isNaN(time)) throw new Error('An offer time must be a valid date and time.');
  return new Date(time).toISOString();
}

// ── What the database's `menu_import` does, row for row ───────────────────────────────────────────────────────────────────
// (supabase/migrations/20261201120300_admin_rpc.sql). The demo must answer an import exactly as a live restaurant does, so each rule
// below is the SQL's: up to 500 rows; a missing category is made (matched by name, ignoring case); a dish with the same name in the
// same category is updated, anything else is added at the end; a bad row is skipped, reported by its 1-based position, and never
// stops the good ones.

const MAX_IMPORT = 500;

/** SQL `btrim` takes off spaces only; a tab or line break inside a cell stays. */
const btrim = (value: unknown) => String(value ?? '').replace(/^ +| +$/g, '');

/** `char_length`: characters, not UTF-16 units, so an emoji counts once. */
const charLength = (value: string) => Array.from(value).length;

/** The cell as `row ->> key` reads it: text, with a JSON null or a missing key being nothing at all. */
const cellOf = (row: unknown, key: keyof MenuImportRow): string | null => {
  const value = row !== null && typeof row === 'object' ? (row as Record<string, unknown>)[key] : undefined;
  return value === undefined || value === null ? null : String(value);
};

/** "250", 250, "₹1,200" and "12.50" are prices; anything else is null. */
function importPrice(raw: string | null): number | null {
  const text = btrim(raw).replace(/[,\s₹$]/g, '');
  return /^[0-9]+(\.[0-9]{1,2})?$/.test(text) ? Number(text) : null;
}

function importDietary(raw: string | null): MenuItem['dietary'] {
  switch (btrim(raw).toLowerCase()) {
    case 'veg':
    case 'vegetarian':
      return 'veg';
    case 'non_veg':
    case 'non-veg':
    case 'nonveg':
    case 'non veg':
      return 'non_veg';
    case 'egg':
      return 'egg';
    default:
      return null;
  }
}

/** `::boolean` as Postgres reads it. Null stays null (the column's default applies); a word it does not know fails the row. */
function importFlag(raw: string | null): boolean | null {
  if (raw === null) return null;
  const word = raw.trim().toLowerCase();
  if (['true', 't', 'yes', 'y', 'on', '1'].includes(word)) return true;
  if (['false', 'f', 'no', 'n', 'off', '0'].includes(word)) return false;
  throw new Error('row-invalid');
}

/** The `left(nullif(btrim(text), ''), 500)` of the SQL: nothing when blank. */
const importDescription = (raw: string | null) => {
  const text = btrim(raw);
  return text ? Array.from(text).slice(0, 500).join('') : null;
};

export const adminCatalog: Pick<AdminService, 'menu' | 'offers'> = {
  menu: {
    // Every dish carries `isListed` (like the live adapter, whose column always has a value): a seeded dish that never said so is on the menu.
    async list() {
      return [...readDb().menu].sort(bySortOrder).map((c) => (c.items.some((i) => i.isListed === undefined) ? { ...c, items: c.items.map((i) => (i.isListed === undefined ? { ...i, isListed: true } : i)) } : c));
    },

    // `icon`: undefined keeps what is stored, null is "Automatic", a name from CATEGORY_ICONS sets it (anything else is refused, like the live adapter does).
    async saveCategory(_restaurant, category: Pick<MenuCategory, 'id' | 'name' | 'icon'> & { sortOrder?: number }) {
      const name = tidy(category.name);
      if (!name.en) throw new Error('A category needs a name in English.');
      if (category.icon !== undefined && category.icon !== null && !isCategoryIcon(category.icon)) throw new Error('icon-invalid');
      let saved!: MenuCategory;
      updateDb((db) => {
        const ordered = [...db.menu].sort(bySortOrder);
        const existing = category.id ? ordered.find((c) => c.id === category.id) : undefined;
        if (category.id && !existing) throw new Error(`The category ${category.id} does not exist.`);

        const icon = category.icon === undefined ? {} : { icon: category.icon };
        const target: MenuCategory = existing
          ? { ...existing, name, ...icon }
          : { id: newId('cat-', name.en!, new Set(ordered.map((c) => c.id))), name, sortOrder: 0, ...icon, items: [] };
        const others = ordered.filter((c) => c.id !== target.id);
        // `sortOrder` is the position the category should take (1 is first); without it a new category goes last and an old one stays.
        const position =
          category.sortOrder === undefined
            ? existing
              ? ordered.indexOf(existing)
              : others.length
            : Math.min(Math.max(category.sortOrder - 1, 0), others.length);
        db.menu = numbered([...others.slice(0, position), target, ...others.slice(position)]);
        saved = db.menu[position];
      });
      return saved;
    },

    async deleteCategory(_restaurant, categoryId) {
      updateDb((db) => {
        db.menu = numbered([...db.menu].sort(bySortOrder).filter((c) => c.id !== categoryId));
      });
    },

    // The codes are the live adapter's, so a screen explains a refusal the same way in the demo and on a real restaurant.
    async saveItem(_restaurant, item) {
      const name = tidy(item.name);
      if (!name.en) throw new Error('name-required');
      if (!Number.isFinite(item.price) || item.price <= 0 || item.price >= 1_000_000) throw new Error('price-invalid');
      const spice = item.spiceLevel ?? null;
      if (spice !== null && ![0, 1, 2, 3].includes(spice)) throw new Error('spice-invalid');
      const prep = item.prepMinutes ?? null;
      if (prep !== null && !(Number.isInteger(prep) && prep >= 1 && prep <= 240)) throw new Error('prep-invalid');
      const options = tidyOptions(item.options);
      checkOptions(options);
      const badges = tidyBadges(item.badges);
      let saved!: MenuItem;
      updateDb((db) => {
        const category = db.menu.find((c) => c.id === item.categoryId);
        if (!category) throw new Error(`The category ${item.categoryId} does not exist, so the dish cannot be saved into it.`);
        const all = db.menu.flatMap((c) => c.items);
        const existing = item.id ? all.find((i) => i.id === item.id) : undefined;
        if (item.id && !existing) throw new Error(`The dish ${item.id} does not exist.`);
        // What the database's trigger refuses: a link to itself, to a dish that is not there, to another combo, or a dish that other combos use turned into a combo.
        checkLinks(all, existing ? existing.id : '', options);

        saved = {
          ...item,
          id: existing ? existing.id : newId('', name.en!, new Set(all.map((i) => i.id))),
          // Only what the caller says: a caller that does not know the field keeps what the dish had, and a new dish is on the menu.
          isListed: item.isListed ?? existing?.isListed ?? true,
          name,
          description: tidy(item.description),
          price: round2(item.price),
          imageUrl: item.imageUrl ?? null,
          dietary: item.dietary ?? null,
          spiceLevel: spice,
          prepMinutes: prep,
          options,
          badges,
        };
        const stays = existing?.categoryId === saved.categoryId;
        db.menu = db.menu.map((c) => {
          if (c.id === saved.categoryId) {
            return { ...c, items: stays ? c.items.map((i) => (i.id === saved.id ? saved : i)) : [...c.items, saved] };
          }
          return existing && c.id === existing.categoryId ? { ...c, items: c.items.filter((i) => i.id !== saved.id) } : c;
        });
      });
      return saved;
    },

    async deleteItem(_restaurant, itemId) {
      updateDb((db) => {
        db.menu = db.menu.map((c) => (c.items.some((i) => i.id === itemId) ? { ...c, items: c.items.filter((i) => i.id !== itemId) } : c));
      });
    },

    // Like `categories_reorder`: the listed categories take their places in that order. One the list leaves out follows them, in its old order.
    async reorderCategories(_restaurant, categoryIds) {
      updateDb((db) => {
        const ordered = [...db.menu].sort(bySortOrder);
        const listed = categoryIds.map((id) => ordered.find((c) => c.id === id)).filter((c): c is MenuCategory => c !== undefined);
        const rest = ordered.filter((c) => !categoryIds.includes(c.id));
        db.menu = numbered([...listed, ...rest]);
      });
    },

    // Like `items_reorder`: only dishes that are in this category count, so an id from another one is ignored.
    async reorderItems(_restaurant, categoryId, itemIds) {
      updateDb((db) => {
        db.menu = db.menu.map((c) => {
          if (c.id !== categoryId) return c;
          const listed = itemIds.map((id) => c.items.find((i) => i.id === id)).filter((i): i is MenuItem => i !== undefined);
          return { ...c, items: [...listed, ...c.items.filter((i) => !itemIds.includes(i.id))] };
        });
      });
    },

    // A dish moved to another category goes to the end of it, in the order the dishes had on the menu.
    // `patch` may carry options and badges too (copying sizes and extras to many dishes is one change, like the others).
    async bulkUpdate(_restaurant, itemIds, patch: MenuBulkPatch) {
      if (itemIds.length === 0) return;
      const ids = new Set(itemIds);
      const options = patch.options === undefined ? undefined : tidyOptions(patch.options);
      if (options) checkOptions(options);
      const badges = patch.badges === undefined ? undefined : tidyBadges(patch.badges);
      updateDb((db) => {
        const target = patch.categoryId === undefined ? undefined : db.menu.find((c) => c.id === patch.categoryId);
        if (patch.categoryId !== undefined && !target) throw new Error(`The category ${patch.categoryId} does not exist.`);
        // Copying a combo's groups is one statement in the database: any dish its trigger refuses stops the whole copy, before anything is written.
        if (options) {
          const before = db.menu.flatMap((c) => c.items);
          for (const dish of before) if (ids.has(dish.id)) checkLinks(before, dish.id, options);
        }
        const change = (item: MenuItem): MenuItem => ({
          ...item,
          ...(patch.isAvailable !== undefined ? { isAvailable: patch.isAvailable } : {}),
          ...(patch.isPopular !== undefined ? { isPopular: patch.isPopular } : {}),
          ...(patch.categoryId !== undefined ? { categoryId: patch.categoryId } : {}),
          ...(options ? { options } : {}),
          ...(badges ? { badges } : {}),
        });
        const ordered = [...db.menu].sort(bySortOrder);
        const moved = patch.categoryId === undefined ? [] : ordered.flatMap((c) => c.items.filter((i) => ids.has(i.id) && c.id !== patch.categoryId)).map(change);
        db.menu = ordered.map((c) => {
          if (patch.categoryId !== undefined && c.id === patch.categoryId) {
            return { ...c, items: [...c.items.map((i) => (ids.has(i.id) ? change(i) : i)), ...moved] };
          }
          if (patch.categoryId !== undefined) return c.items.some((i) => ids.has(i.id)) ? { ...c, items: c.items.filter((i) => !ids.has(i.id)) } : c;
          return c.items.some((i) => ids.has(i.id)) ? { ...c, items: c.items.map((i) => (ids.has(i.id) ? change(i) : i)) } : c;
        });
      });
    },

    async bulkDelete(_restaurant, itemIds) {
      if (itemIds.length === 0) return;
      const ids = new Set(itemIds);
      updateDb((db) => {
        db.menu = db.menu.map((c) => (c.items.some((i) => ids.has(i.id)) ? { ...c, items: c.items.filter((i) => !ids.has(i.id)) } : c));
      });
    },

    async importRows(_restaurant, rows) {
      if (!Array.isArray(rows)) throw new Error('rows-invalid');
      if (rows.length > MAX_IMPORT) throw new Error('too-many-rows');

      const result: MenuImportResult = { categoriesCreated: 0, created: 0, updated: 0, errors: [] };
      updateDb((db) => {
        // A working copy: every row sees what the rows before it made (a second row for a new category lands in it), and the
        // seeded constants are never touched.
        let menu: MenuCategory[] = [...db.menu].sort(bySortOrder).map((c) => ({ ...c, items: [...c.items] }));
        const taken = new Set(menu.flatMap((c) => [c.id, ...c.items.map((i) => i.id)]));

        rows.forEach((row, at) => {
          const fail = (reason: string) => result.errors.push({ row: at + 1, reason });
          try {
            const categoryName = btrim(cellOf(row, 'category'));
            const name = btrim(cellOf(row, 'name'));
            const price = importPrice(cellOf(row, 'price'));
            const dietary = importDietary(cellOf(row, 'dietary'));

            if (categoryName === '' || charLength(categoryName) > 60) return fail('category-invalid');
            if (name === '' || charLength(name) > 80) return fail('name-invalid');
            if (price === null || price >= 1_000_000) return fail('price-invalid');
            // The database reads these inside the insert, after the category exists; here they are read first so a bad word costs nothing.
            const available = importFlag(cellOf(row, 'available'));
            const popular = importFlag(cellOf(row, 'popular'));
            const description = importDescription(cellOf(row, 'description'));

            let category = menu.find((c) => (c.name.en ?? '').toLowerCase() === categoryName.toLowerCase());
            if (!category) {
              category = { id: newId('cat-', categoryName, taken), name: { en: categoryName }, sortOrder: menu.length + 1, items: [] };
              taken.add(category.id);
              menu = [...menu, category];
              result.categoriesCreated += 1;
            }
            const home = category;
            const existing = home.items.find((i) => (i.name.en ?? '').toLowerCase() === name.toLowerCase());
            let next: MenuItem;
            if (!existing) {
              const id = newId('', name, taken);
              taken.add(id);
              next = {
                id,
                categoryId: home.id,
                name: { en: name },
                description: description ? { en: description } : {},
                price: round2(price),
                imageUrl: null,
                dietary,
                isAvailable: available ?? true,
                isPopular: popular ?? false,
                spiceLevel: null,
                prepMinutes: null,
                options: [],
                badges: [],
              };
              result.created += 1;
            } else {
              // An update only changes what the row says: a blank description, an unknown marker or an empty flag leave the dish as it was.
              next = {
                ...existing,
                price: round2(price),
                description: description ? { ...existing.description, en: description } : existing.description,
                dietary: dietary ?? existing.dietary,
                isAvailable: available ?? existing.isAvailable,
                isPopular: popular ?? existing.isPopular,
              };
              result.updated += 1;
            }
            menu = menu.map((c) => (c.id === home.id ? { ...c, items: existing ? c.items.map((i) => (i.id === existing.id ? next : i)) : [...c.items, next] } : c));
          } catch {
            // Every failure the SQL's `when others` catches is `row-invalid`, apart from the three rules checked above.
            fail('row-invalid');
          }
        });
        db.menu = numbered(menu);
      });
      return result;
    },
  },

  offers: {
    async list() {
      return readDb().offers.map(asAdminOffer);
    },

    async save(_restaurant, offer, previousCode) {
      const code = normaliseOfferCode(offer.code);
      if (!OFFER_CODE.test(code)) throw new Error('An offer code is 4 to 16 letters or digits (A to Z, 0 to 9).');
      const title = tidy(offer.title);
      if (!title.en) throw new Error('An offer needs a title in English.');
      if (!Number.isFinite(offer.percentOff) || offer.percentOff < 1 || offer.percentOff > 100) throw new Error('Percent off must be from 1 to 100.');
      if (!Number.isFinite(offer.minSubtotal) || offer.minSubtotal < 0) throw new Error('The minimum order cannot be negative.');
      if (offer.maxDiscount !== null && !(offer.maxDiscount > 0)) throw new Error('The maximum discount must be above zero, or left out.');

      // The same refusals the live adapter makes, in the same words.
      const startsAt = instantOf(offer.startsAt);
      const endsAt = instantOf(offer.endsAt);
      if (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt)) throw new Error('The offer must end after it starts.');
      if (offer.maxRedemptions != null && !(Number.isInteger(offer.maxRedemptions) && offer.maxRedemptions > 0)) {
        throw new Error('The redemption limit must be a whole number above zero, or left out.');
      }

      const previous = previousCode === undefined ? undefined : normaliseOfferCode(previousCode);
      return updateDb((db) => {
        if (db.offers.some((o) => o.code === code && o.code !== previous)) throw new Error(`The code ${code} is already used by another offer.`);
        const index = previous === undefined ? -1 : db.offers.findIndex((o) => o.code === previous);
        const before = index >= 0 ? db.offers[index] : undefined;
        // The rule fields (kind, buy and get counts, what it counts, automatic or not) are checked like the database's own checks do (offer-fields.ts).
        const rule = offerRuleFields(offer, before ?? null);
        // A field the caller leaves out (undefined) keeps what the offer had, like the database column; null clears it. How often an offer
        // has been used is the system's to count: whatever the form held, the count is the stored one. The same goes for when the offer was
        // made: it is set once, when the offer is created, and no edit changes it (it decides which of two equal offers is the older).
        const saved: Offer = {
          code,
          title,
          description: tidy(offer.description),
          percentOff: offer.percentOff,
          minSubtotal: round2(offer.minSubtotal),
          maxDiscount: offer.maxDiscount === null ? null : round2(offer.maxDiscount),
          ...rule,
          isActive: offer.isActive ?? before?.isActive ?? true,
          startsAt: offer.startsAt === undefined ? (before?.startsAt ?? null) : startsAt,
          endsAt: offer.endsAt === undefined ? (before?.endsAt ?? null) : endsAt,
          maxRedemptions: offer.maxRedemptions === undefined ? (before?.maxRedemptions ?? null) : offer.maxRedemptions,
          redeemedCount: before?.redeemedCount ?? 0,
          createdAt: before ? before.createdAt : new Date().toISOString(),
        };
        db.offers = index >= 0 ? db.offers.map((o, i) => (i === index ? saved : o)) : [...db.offers, saved];
      }).offers.map(asAdminOffer);
    },

    async delete(_restaurant, code) {
      const target = normaliseOfferCode(code);
      return updateDb((db) => {
        db.offers = db.offers.filter((o) => o.code !== target);
      }).offers.map(asAdminOffer);
    },
  },
};
