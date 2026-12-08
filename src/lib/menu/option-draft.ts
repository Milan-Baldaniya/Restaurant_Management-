// The sizes and extras editor works on a DRAFT of text boxes (strings an owner is typing), not on the stored groups. This file turns one into
// the other and back, builds the starting points (a size group, extras, a "choose one" group, the thali template), fills a choice from a
// preset, and says in a sentence how many choices a guest may make. PURE: only `import type` plus the frozen option helpers, so the unit
// tests run it under node's type stripping.
//
// Three kinds of card, one stored shape. The stored group has no "kind of card" field (docs/menu/PROGRESS.md, M-1), so the editor
// remembers it in the group's id: `size…`, `xtra…`, `pick…` (an id is only 4 to 12 letters and digits, never shown). A group made elsewhere
// (the demo menu) is read by its id the same way when it follows that convention (the demo's `sizebiry` is the sizes of its biryani), else
// by its shape: a multi group is extras, any other group is a "choose one" group. It is never GUESSED to be sizes from its prices: a bread
// that costs 0, 20 and 30 would look like sizes.
import type { LocalizedText } from '../../i18n/types';
import type { ItemOptionGroup } from '../services/types';
import { OPTION_LIMITS, newOptionId, validateOptions } from './options.ts';
import type { ChoicePreset } from './presets.ts';
import { MAX_DISH_PRICE, deltasToSizes, parseMoney, sizesToDeltas } from './size-variants.ts';

export type GroupMode = 'size' | 'extra' | 'choose';

export interface ChoiceDraft {
  id: string;
  en: string;
  hi: string;
  gu: string;
  /** Sizes: the absolute price. Extras and "choose one": what the choice adds ("" is nothing). */
  amount: string;
  available: boolean;
  isDefault: boolean;
}

export interface GroupDraft {
  id: string;
  mode: GroupMode;
  en: string;
  hi: string;
  gu: string;
  /** 0 or 1 for a single group (1 is "required"); for extras the fewest a guest must pick. Sizes are always 1. */
  min: number;
  /** Extras only: the most a guest may pick, as typed. "" means any number. */
  limit: string;
  choices: ChoiceDraft[];
}

export interface TitleSet {
  en: string;
  hi: string;
  gu: string;
}

/** The id prefix that says which card a group is. */
export const GROUP_PREFIX: Record<GroupMode, string> = { size: 'size', extra: 'xtra', choose: 'pick' };

export const DEFAULT_TITLES: Record<'size' | 'extra', TitleSet> = {
  size: { en: 'Size', hi: 'आकार', gu: 'કદ' },
  extra: { en: 'Extras', hi: 'अतिरिक्त चीज़ें', gu: 'વધારાની વસ્તુઓ' },
};

/** The two groups of the thali template. The owner renames them and fills in the choices. */
export const THALI_TITLES: readonly TitleSet[] = [
  { en: 'Choose sabzi', hi: 'सब्ज़ी चुनें', gu: 'શાક પસંદ કરો' },
  { en: 'Choose dal/kadhi', hi: 'दाल/कढ़ी चुनें', gu: 'દાળ/કઢી પસંદ કરો' },
];

const paise = (rupees: number): number => Math.round(rupees * 100);
const amountText = (value: number): string => String(value);
const textOf = (en: string, hi: string, gu: string): LocalizedText => ({ en: en.trim(), ...(hi.trim() ? { hi: hi.trim() } : {}), ...(gu.trim() ? { gu: gu.trim() } : {}) });

// ── Ids ──────────────────────────────────────────────────────────────────────────────────────────────────────────────

function freshId(prefix: string, taken: ReadonlySet<string>, random?: () => number): string {
  for (;;) {
    const id = prefix + newOptionId(new Set(), random).slice(0, 8 - prefix.length);
    if (!taken.has(id)) return id;
  }
}

/** Every group and choice id in the draft (they share one namespace per dish). */
export function takenIds(groups: readonly GroupDraft[]): Set<string> {
  const ids = new Set<string>();
  for (const group of groups) {
    ids.add(group.id);
    for (const choice of group.choices) ids.add(choice.id);
  }
  return ids;
}

// ── Stored groups to a draft ─────────────────────────────────────────────────────────────────────────────────────────

/** Which card a stored group is shown as. `sizeTaken` is true once an earlier group is already the sizes (a dish has one size group). */
export function modeOfGroup(group: ItemOptionGroup, sizeTaken: boolean): GroupMode {
  if (group.kind === 'multi') return 'extra';
  return group.id.startsWith(GROUP_PREFIX.size) && group.min >= 1 && !sizeTaken ? 'size' : 'choose';
}

/** The draft of a dish's stored groups. `price` is the dish price, which sizes are shown against. */
export function draftFromGroups(groups: readonly ItemOptionGroup[], price: number): GroupDraft[] {
  let sizeTaken = false;
  return groups.map((group) => {
    const mode = modeOfGroup(group, sizeTaken);
    if (mode === 'size') sizeTaken = true;
    const sizes = mode === 'size' ? deltasToSizes(price, group.choices.map((choice) => choice.delta)) : [];
    return {
      id: group.id,
      mode,
      en: group.name.en ?? '',
      hi: group.name.hi ?? '',
      gu: group.name.gu ?? '',
      min: mode === 'size' ? 1 : group.min,
      limit: mode === 'extra' && group.max < group.choices.length ? String(group.max) : '',
      choices: group.choices.map((choice, i) => ({
        id: choice.id,
        en: choice.name.en ?? '',
        hi: choice.name.hi ?? '',
        gu: choice.name.gu ?? '',
        amount: mode === 'size' ? amountText(sizes[i]) : choice.delta === 0 ? '' : amountText(choice.delta),
        available: choice.available,
        isDefault: choice.isDefault === true,
      })),
    };
  });
}

// ── A draft to stored groups ─────────────────────────────────────────────────────────────────────────────────────────

/** A row nobody has typed in: it is left out when saving, so a spare empty row never stops a save. */
export const isBlankChoice = (choice: ChoiceDraft): boolean => !choice.en.trim() && !choice.hi.trim() && !choice.gu.trim() && !choice.amount.trim() && !choice.isDefault;

/** What a guest may pick in a group, from the draft: kind, fewest, most, and whether the "most" box holds something that is not a number. */
export function limitsOf(group: GroupDraft, atLeastChoices = 0): { kind: 'single' | 'multi'; min: number; max: number; limitInvalid: boolean } {
  if (group.mode !== 'extra') return { kind: 'single', min: group.min >= 1 ? 1 : 0, max: 1, limitInvalid: false };
  // `atLeastChoices` is for the screen: a group with no real choice yet is invalid anyway, but counting it as having one keeps "required"
  // switchable (and the sentence under it right) while the owner is still filling it in. Saving never passes it.
  const n = Math.max(group.choices.filter((choice) => !isBlankChoice(choice)).length, atLeastChoices);
  const min = Math.min(Math.max(Math.trunc(group.min) || 0, 0), n);
  const text = group.limit.trim();
  const typed = text === '' ? n : /^\d{1,3}$/.test(text) ? Number(text) : Number.NaN;
  if (!Number.isInteger(typed) || typed < 1) return { kind: 'multi', min, max: Math.max(n, min), limitInvalid: true };
  return { kind: 'multi', min, max: Math.max(Math.min(typed, n), min), limitInvalid: false };
}

export interface DraftResult {
  /** The groups to store. Meaningless while `problems` is not empty. */
  groups: ItemOptionGroup[];
  /** The dish price the sizes imply (the cheapest size); null when there are no sizes, or they are not all valid. */
  price: number | null;
  /** What is wrong, as short codes: `validateOptions`' codes plus `size-price` and `limit`. Empty means valid. */
  problems: string[];
}

export function groupsFromDraft(drafts: readonly GroupDraft[]): DraftResult {
  const extra = new Set<string>();
  let price: number | null = null;
  const groups: ItemOptionGroup[] = [];

  for (const draft of drafts) {
    const rows = draft.choices.filter((choice) => !isBlankChoice(choice));
    let deltas: number[];
    if (draft.mode === 'size') {
      const amounts = rows.map((choice) => parseMoney(choice.amount));
      const valid = rows.length > 0 && amounts.every((amount) => amount !== null && amount > 0 && amount <= MAX_DISH_PRICE);
      const sizes = valid ? sizesToDeltas(amounts as number[]) : null;
      if (sizes) {
        price = sizes.price;
        deltas = sizes.deltas;
      } else {
        if (rows.length > 0) extra.add('size-price');
        deltas = rows.map(() => 0);
      }
    } else {
      deltas = rows.map((choice) => (choice.amount.trim() === '' ? 0 : (parseMoney(choice.amount) ?? Number.NaN)));
    }

    const limits = limitsOf(draft);
    if (limits.limitInvalid) extra.add('limit');
    let defaultSeen = false;
    groups.push({
      id: draft.id,
      name: textOf(draft.en, draft.hi, draft.gu),
      kind: limits.kind,
      min: limits.min,
      max: limits.max,
      choices: rows.map((choice, i) => {
        // A single group pre-selects at most one choice.
        const isDefault = choice.isDefault && (limits.kind === 'multi' || !defaultSeen);
        if (isDefault) defaultSeen = true;
        return { id: choice.id, name: textOf(choice.en, choice.hi, choice.gu), delta: deltas[i], available: choice.available, ...(isDefault ? { isDefault: true } : {}) };
      }),
    });
  }

  return { groups, price, problems: [...new Set([...validateOptions(groups), ...extra])] };
}

// ── What a field says about itself ───────────────────────────────────────────────────────────────────────────────────

/** `size-price` for a size without a positive price, `amount` for an extra amount that is not 0 to 10,000 with 2 decimals, else null. */
export function amountProblem(mode: GroupMode, amount: string): 'size-price' | 'amount' | null {
  const value = parseMoney(amount);
  if (mode === 'size') return value !== null && value > 0 && value <= MAX_DISH_PRICE ? null : 'size-price';
  if (amount.trim() === '') return null;
  return value !== null && value <= OPTION_LIMITS.maxDelta ? null : 'amount';
}

export type Rule =
  | { kind: 'one' }
  | { kind: 'optionalOne' }
  | { kind: 'any' }
  | { kind: 'upTo'; max: number }
  | { kind: 'atLeast'; min: number }
  | { kind: 'exactly'; min: number }
  | { kind: 'between'; min: number; max: number };

/** How many choices a guest may make, in the terms an owner reads ("choose 1", "up to 3"). `count` is the number of choices in the group. */
export function ruleOf(limits: { kind: 'single' | 'multi'; min: number; max: number }, count: number): Rule {
  if (limits.kind === 'single') return limits.min >= 1 ? { kind: 'one' } : { kind: 'optionalOne' };
  const unlimited = limits.max >= count;
  if (limits.min < 1) return unlimited ? { kind: 'any' } : { kind: 'upTo', max: limits.max };
  if (unlimited) return { kind: 'atLeast', min: limits.min };
  return limits.min === limits.max ? { kind: 'exactly', min: limits.min } : { kind: 'between', min: limits.min, max: limits.max };
}

/** How many choices a dish offers in all (the "N options" on a row). */
export const choiceCount = (groups: readonly ItemOptionGroup[]): number => groups.reduce((sum, group) => sum + group.choices.length, 0);

// ── Building and changing a draft ────────────────────────────────────────────────────────────────────────────────────

export function newChoice(taken: ReadonlySet<string>, random?: () => number): ChoiceDraft {
  return { id: freshId('', taken, random), en: '', hi: '', gu: '', amount: '', available: true, isDefault: false };
}

interface NewGroupOptions {
  random?: () => number;
  title?: TitleSet;
  /** How many empty rows to start with. */
  rows?: number;
  /** The amount of the first row (a size group starts with the dish price typed so far). */
  firstAmount?: string;
  min?: number;
}

/** A new empty group of one kind. Pass the draft's current ids as `taken` so the new ids cannot clash. */
export function newGroup(mode: GroupMode, taken: ReadonlySet<string>, options: NewGroupOptions = {}): GroupDraft {
  const ids = new Set(taken);
  const id = freshId(GROUP_PREFIX[mode], ids, options.random);
  ids.add(id);
  const title = options.title ?? (mode === 'choose' ? { en: '', hi: '', gu: '' } : DEFAULT_TITLES[mode]);
  const rows = options.rows ?? (mode === 'size' ? 2 : 1);
  const choices: ChoiceDraft[] = [];
  for (let i = 0; i < rows; i += 1) {
    const choice = newChoice(ids, options.random);
    ids.add(choice.id);
    choices.push(i === 0 && options.firstAmount ? { ...choice, amount: options.firstAmount } : choice);
  }
  return { id, mode, ...title, min: mode === 'size' ? 1 : (options.min ?? (mode === 'choose' ? 1 : 0)), limit: '', choices };
}

/** The thali template: two required "choose one" groups to rename, with two empty rows each. */
export function thaliGroups(taken: ReadonlySet<string>, random?: () => number): GroupDraft[] {
  const ids = new Set(taken);
  const made: GroupDraft[] = [];
  for (const title of THALI_TITLES) {
    const group = newGroup('choose', ids, { random, title, rows: 2, min: 1 });
    ids.add(group.id);
    for (const choice of group.choices) ids.add(choice.id);
    made.push(group);
  }
  return made;
}

/** True when a choice of this name (in English, ignoring case) is already in the group. */
export const hasPreset = (group: GroupDraft, preset: ChoicePreset): boolean => group.choices.some((choice) => choice.en.trim().toLowerCase() === preset.name.en.toLowerCase());

/** Fills the first empty row with the preset's names in all three languages, or adds a row when none is empty (up to the limit). */
export function applyPreset(group: GroupDraft, preset: ChoicePreset, taken: ReadonlySet<string>, random?: () => number): GroupDraft {
  const names = { en: preset.name.en, hi: preset.name.hi, gu: preset.name.gu };
  const empty = group.choices.findIndex((choice) => !choice.en.trim() && !choice.hi.trim() && !choice.gu.trim());
  if (empty >= 0) return { ...group, choices: group.choices.map((choice, i) => (i === empty ? { ...choice, ...names } : choice)) };
  if (group.choices.length >= OPTION_LIMITS.choicesPerGroup) return group;
  return { ...group, choices: [...group.choices, { ...newChoice(taken, random), ...names }] };
}

/** Pre-selects (or clears) one choice. In a single group selecting one clears the others. */
export function setDefault(group: GroupDraft, choiceId: string, on: boolean): GroupDraft {
  const single = group.mode !== 'extra';
  return { ...group, choices: group.choices.map((choice) => (choice.id === choiceId ? { ...choice, isDefault: on } : single && on ? { ...choice, isDefault: false } : choice)) };
}

/** A copy of the list with the item at `from` moved one place up (-1) or down (1). The same list when it cannot move. */
export function moved<T>(list: readonly T[], from: number, delta: -1 | 1): T[] {
  const to = from + delta;
  if (from < 0 || from >= list.length || to < 0 || to >= list.length) return [...list];
  const next = [...list];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}
