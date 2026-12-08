// The combo editor works on a DRAFT, like the sizes and extras editor does: strings an owner is typing, not the stored groups. A combo is a dish whose option groups
// hold LINKED choices (a choice that stands for a dish already on the menu, docs/menu/combo-spec.md); this file splits a dish's stored groups into the typed ones
// (sizes, extras, "choose one" of typed names: option-draft.ts) and the combo ones (any group with a linked choice), turns the combo ones into a draft and back,
// builds the starting points (included dishes, a "choose one of" group, optional dishes) from dishes picked off the menu, and names what is wrong in short codes.
// PURE: only `import type` plus the frozen helpers, so the unit tests run it under node's type stripping.
//
// A dish is never typed here: a linked choice keeps its `itemId`, and the names the editor shows for it are the dish's LIVE names (the caller looks the dish up by id in
// the loaded menu). The names stored on the choice are only a cache, refreshed from the live dish every time the combo is saved.
//
// Three kinds of group, one stored shape (the lead's contract, docs/menu/CONTRACT-D.md). Which kind a stored group is shown as is read from its SHAPE, never from its id,
// so a combo made elsewhere (the demo's showcase) opens the same way:
//   included  a required single group with ONE choice (pre-selected, with a count)
//   choose    a single group with two or more choices ("Burger: Aloo tikki / Veg")
//   optional  a multi group (or an optional single dish): the guest may add any of them
import type { LocalizedText } from '../../i18n/types';
import type { ItemOptionChoice, ItemOptionGroup, MenuItem } from '../services/types';
import { cachedName, choiceFromDish, isLinked, linkProblems, qtyOf } from './links.ts';
import { LINK_QTY_MAX, OPTION_LIMITS, newOptionId, validateOptions } from './options.ts';
import { parseMoney } from './size-variants.ts';

export type ComboMode = 'included' | 'choose' | 'optional';

/** The dish a choice stands for, as far as the editor needs to know it. */
export type ComboDish = Pick<MenuItem, 'id' | 'name'>;

export interface ComboChoiceDraft {
  id: string;
  /** The dish this choice stands for. Absent for a typed choice that was made outside this editor (it is kept as it is). */
  itemId?: string;
  /** The stored names: a cache of the dish's names for a linked choice, the typed name for any other. */
  name: LocalizedText;
  /** How many of the dish, as typed. Only a linked choice has one; the editor shows it for an included dish. */
  qty: string;
  /** The extra charge, as typed ("" is none). */
  amount: string;
  available: boolean;
  isDefault: boolean;
}

export interface ComboGroupDraft {
  id: string;
  mode: ComboMode;
  /** The group's name, as typed (an included dish's group is named "Included"). */
  en: string;
  hi: string;
  gu: string;
  /** The fewest the guest must take. The editor writes 1 for "choose one of" and 0 for optional dishes; a group made elsewhere keeps its own. */
  min: number;
  /** Optional dishes: the most the guest may take; null is "any number" (as many as there are choices). */
  max: number | null;
  choices: ComboChoiceDraft[];
}

export interface TitleSet {
  en: string;
  hi: string;
  gu: string;
}

/** The id prefix of each kind of group (ids are only 4 to 12 letters and digits and are never shown). */
export const COMBO_PREFIX: Record<ComboMode, string> = { included: 'incl', choose: 'cone', optional: 'copt' };

export const INCLUDED_TITLE: TitleSet = { en: 'Included', hi: 'शामिल', gu: 'સામેલ' };
export const OPTIONAL_TITLE: TitleSet = { en: 'Add-ons', hi: 'अतिरिक्त व्यंजन', gu: 'વધારાની વાનગીઓ' };
const NO_TITLE: TitleSet = { en: '', hi: '', gu: '' };

const textOf = (en: string, hi: string, gu: string): LocalizedText => ({ en: en.trim(), ...(hi.trim() ? { hi: hi.trim() } : {}), ...(gu.trim() ? { gu: gu.trim() } : {}) });

// ── Which groups are combo groups ────────────────────────────────────────────────────────────────────────────────────────

/** A group that holds at least one linked choice. */
export const isComboGroup = (group: Pick<ItemOptionGroup, 'choices'>): boolean => group.choices.some(isLinked);

/** The dish's stored groups split into the typed ones (the sizes and extras editor) and the combo ones (this editor), each in its own order. */
export function splitGroups(groups: readonly ItemOptionGroup[]): { typed: ItemOptionGroup[]; combo: ItemOptionGroup[] } {
  const typed: ItemOptionGroup[] = [];
  const combo: ItemOptionGroup[] = [];
  for (const group of groups) (isComboGroup(group) ? combo : typed).push(group);
  return { typed, combo };
}

/** How many parts a combo has: its groups of linked dishes (one included dish, one "choose one of" group and one optional group are three parts). */
export const comboParts = (groups: readonly ItemOptionGroup[]): number => groups.filter(isComboGroup).length;

/** How many choices a dish offers in typed groups: the "N options" on a row (a combo's dishes are counted as parts, not as options). */
export const typedChoiceCount = (groups: readonly ItemOptionGroup[]): number => groups.reduce((sum, group) => (isComboGroup(group) ? sum : sum + group.choices.length), 0);

/** Which kind of group a stored combo group is shown as. */
export function comboModeOf(group: Pick<ItemOptionGroup, 'kind' | 'min' | 'choices'>): ComboMode {
  if (group.kind === 'multi') return 'optional';
  if (group.choices.length === 1) return group.min >= 1 ? 'included' : 'optional';
  return 'choose';
}

// ── Stored groups to a draft, and back ───────────────────────────────────────────────────────────────────────────────────

export function comboFromGroups(groups: readonly ItemOptionGroup[]): ComboGroupDraft[] {
  return groups.map((group) => ({
    id: group.id,
    mode: comboModeOf(group),
    en: group.name.en ?? '',
    hi: group.name.hi ?? '',
    gu: group.name.gu ?? '',
    min: group.min >= 1 ? group.min : 0,
    max: group.kind === 'multi' && group.max < group.choices.length ? group.max : null,
    choices: group.choices.map((choice) => ({
      id: choice.id,
      ...(isLinked(choice) ? { itemId: choice.itemId } : {}),
      name: choice.name,
      qty: String(qtyOf(choice)),
      amount: choice.delta === 0 ? '' : String(choice.delta),
      available: choice.available,
      isDefault: choice.isDefault === true,
    })),
  }));
}

/**
 * The names stored on a linked choice: the dish's names, each cut to the 60 characters a choice name may have. English must be there (the database refuses a choice
 * without it), so a dish named in one other language only lends that name to English; it is only a cache.
 */
export function cacheName(name: LocalizedText): LocalizedText {
  const cached = cachedName(name);
  if (cached.en) return cached;
  const first = Object.values(cached).find((value) => typeof value === 'string' && value !== '');
  return first ? { ...cached, en: first } : cached;
}

export interface ComboResult {
  /** The groups to store. Meaningless while `problems` is not empty. */
  groups: ItemOptionGroup[];
  /** What is wrong, as short codes: `combo-missing`, `combo-count`, `combo-few`, `combo-empty`, `delta`. Empty means fine (the whole dish is checked by the caller). */
  problems: string[];
}

/**
 * The stored groups of a combo draft. `dishOf` looks a dish up by id in the loaded menu: a linked choice is written with the dish's current names (the cache), and a
 * dish that is not there is reported (`combo-missing`) and keeps what the choice already held.
 */
export function groupsFromCombo(drafts: readonly ComboGroupDraft[], dishOf: (id: string) => ComboDish | undefined): ComboResult {
  const problems = new Set<string>();
  const groups = drafts.map((draft): ItemOptionGroup => {
    if (draft.choices.length === 0) problems.add('combo-empty');
    else if (draft.mode === 'choose' && draft.choices.length < 2) problems.add('combo-few');

    let defaultSeen = false;
    const choices = draft.choices.map((choice): ItemOptionChoice => {
      const delta = choice.amount.trim() === '' ? 0 : (parseMoney(choice.amount) ?? Number.NaN);
      if (Number.isNaN(delta)) problems.add('delta');
      // One pre-selected choice at most in a single group; an included dish is always pre-selected.
      const isDefault = draft.mode === 'included' ? true : draft.mode === 'choose' ? choice.isDefault && !defaultSeen : choice.isDefault;
      if (isDefault) defaultSeen = true;

      if (choice.itemId === undefined) return { id: choice.id, name: choice.name, delta, available: choice.available, ...(isDefault ? { isDefault: true } : {}) };

      const text = choice.qty.trim();
      const qty = /^\d{1,2}$/.test(text) && Number(text) >= 1 && Number(text) <= LINK_QTY_MAX ? Number(text) : Number.NaN;
      if (Number.isNaN(qty)) problems.add('combo-count');
      const dish = dishOf(choice.itemId);
      if (!dish) problems.add('combo-missing');
      const base = choiceFromDish({ id: choice.itemId, name: dish ? dish.name : choice.name }, choice.id, { qty: Number.isNaN(qty) ? 1 : qty, delta, isDefault });
      return { ...base, name: dish ? cacheName(dish.name) : choice.name, available: choice.available };
    });

    const n = choices.length;
    const kind = draft.mode === 'optional' ? 'multi' : 'single';
    const min = draft.mode === 'included' ? 1 : draft.mode === 'choose' ? (draft.min >= 1 ? 1 : 0) : Math.min(Math.max(Math.trunc(draft.min) || 0, 0), n);
    const max = kind === 'single' ? 1 : Math.max(draft.max === null ? n : Math.min(draft.max, n), min);
    return { id: draft.id, name: textOf(draft.en, draft.hi, draft.gu), kind, min, max, choices };
  });
  return { groups, problems: [...problems] };
}

/**
 * Everything wrong with the combo part of a dish, as short codes: the draft's own (`groupsFromCombo`), the group and choice rules (`validateOptions` on the combo groups
 * alone) and the link rules against the menu (`linkProblems`: itself, a dish that is gone, another combo, a dish that other combos use). `all` are every group the dish
 * would be saved with (combo and typed), for the limits that count the whole dish.
 */
export function comboProblems(built: ComboResult, all: readonly ItemOptionGroup[], dish: Pick<MenuItem, 'id'>, menu: readonly Pick<MenuItem, 'id' | 'options'>[]): string[] {
  if (built.groups.length === 0) return [];
  const found = new Set<string>(built.problems);
  for (const code of validateOptions(built.groups)) found.add(code);
  for (const code of wholeDishProblems(all)) found.add(code);
  for (const code of linkProblems({ id: dish.id, options: built.groups }, menu)) found.add(code);
  return [...found];
}

/** The limits that count every group of the dish together (the typed ones and the combo ones): too many groups, too much text, an id used twice. */
export const wholeDishProblems = (all: readonly ItemOptionGroup[]): string[] => validateOptions(all).filter((code) => code === 'too-many-groups' || code === 'too-big' || code === 'duplicate-id');

// ── Building and changing a draft ────────────────────────────────────────────────────────────────────────────────────────

/** Every group and choice id of the combo draft (they share one namespace per dish with the typed groups). */
export function takenComboIds(groups: readonly ComboGroupDraft[]): Set<string> {
  const ids = new Set<string>();
  for (const group of groups) {
    ids.add(group.id);
    for (const choice of group.choices) ids.add(choice.id);
  }
  return ids;
}

function freshId(prefix: string, taken: Set<string>, random?: () => number): string {
  for (;;) {
    const id = prefix + newOptionId(new Set(), random).slice(0, 8 - prefix.length);
    if (!taken.has(id)) {
      taken.add(id);
      return id;
    }
  }
}

function choiceOf(dish: ComboDish, taken: Set<string>, random?: () => number): ComboChoiceDraft {
  return { id: freshId('', taken, random), itemId: dish.id, name: cacheName(dish.name), qty: '1', amount: '', available: true, isDefault: false };
}

/**
 * The groups the picked dishes make. Included: one group per dish, pre-selected, so each has its own count. "Choose one of" and optional dishes: one group holding all of
 * them (the owner then names it). Pass the ids already in the dish as `taken` so the new ids cannot clash.
 */
export function newComboGroups(mode: ComboMode, dishes: readonly ComboDish[], taken: ReadonlySet<string>, random?: () => number): ComboGroupDraft[] {
  const ids = new Set(taken);
  if (dishes.length === 0) return [];
  if (mode === 'included') {
    return dishes.map((dish) => {
      const id = freshId(COMBO_PREFIX.included, ids, random);
      return { id, mode, ...INCLUDED_TITLE, min: 1, max: null, choices: [{ ...choiceOf(dish, ids, random), isDefault: true }] };
    });
  }
  const id = freshId(COMBO_PREFIX[mode], ids, random);
  const title = mode === 'optional' ? OPTIONAL_TITLE : NO_TITLE;
  return [{ id, mode, ...title, min: mode === 'choose' ? 1 : 0, max: null, choices: dishes.map((dish) => choiceOf(dish, ids, random)) }];
}

/** The dishes of a group's choices (the linked ones). */
export const linkedIdsOf = (group: ComboGroupDraft): string[] => group.choices.flatMap((choice) => (choice.itemId === undefined ? [] : [choice.itemId]));

/** The dishes already included in the combo, in any group of the kind "included". */
export const includedIds = (groups: readonly ComboGroupDraft[]): Set<string> => new Set(groups.filter((group) => group.mode === 'included').flatMap(linkedIdsOf));

/** The group with these dishes added at the end (a dish already in it is skipped, and a group never grows past the limit of choices). */
export function addDishes(group: ComboGroupDraft, dishes: readonly ComboDish[], taken: ReadonlySet<string>, random?: () => number): ComboGroupDraft {
  const ids = new Set(taken);
  const have = new Set(linkedIdsOf(group));
  const room = Math.max(OPTION_LIMITS.choicesPerGroup - group.choices.length, 0);
  const added = dishes.filter((dish) => !have.has(dish.id)).slice(0, room).map((dish) => choiceOf(dish, ids, random));
  return added.length === 0 ? group : { ...group, choices: [...group.choices, ...added] };
}

/** Pre-selects (or clears) one choice. In a "choose one of" group selecting one clears the others. */
export function setComboDefault(group: ComboGroupDraft, choiceId: string, on: boolean): ComboGroupDraft {
  const single = group.mode !== 'optional';
  return { ...group, choices: group.choices.map((choice) => (choice.id === choiceId ? { ...choice, isDefault: on } : single && on ? { ...choice, isDefault: false } : choice)) };
}

/** How many more dishes a group can take (the limit of choices in a group). */
export const roomIn = (group: ComboGroupDraft): number => Math.max(OPTION_LIMITS.choicesPerGroup - group.choices.length, 0);

/** A dish with a required group of its own (a size to pick, say): in a combo that group is ignored and the guest gets one plain serving, so the owner is told. */
export const hasRequiredOptions = (dish: Pick<MenuItem, 'options'>): boolean => dish.options.some((group) => group.min >= 1);

/** The dishes of a menu a combo may be built from: every dish but the one being edited and the combos (a combo cannot hold a combo). */
export function pickableDishes<T extends Pick<MenuItem, 'id' | 'options'>>(menu: readonly T[], selfId: string): T[] {
  return menu.filter((dish) => dish.id !== selfId && !dish.options.some((group) => group.choices.some(isLinked)));
}
