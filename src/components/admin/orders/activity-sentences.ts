// Turns one recorded change (who did what to which record) into a plain sentence in the person's language. The log is written by
// database triggers, so the shapes are the database's: `entity` is the table, `action` insert, update or delete, and `changes`
// holds `{ column: { from, to } }` for an update or the row itself for an insert or delete, always with `_label` (the name of the
// dish, offer, table or person it was about). Nothing here may throw on a shape it has not seen: an odd entry reads as a generic
// sentence, never as a broken page.
import type { MessageKey } from '@/i18n';
import type { AuditEntry, DishBadge } from '@/lib/services/types';
import { BADGE_KEY } from '../../../lib/menu/badge-keys';

export type Area = 'menu' | 'offers' | 'tables' | 'team' | 'settings';
export const AREAS: Area[] = ['menu', 'offers', 'tables', 'team', 'settings'];
export const AREA_ICON: Record<Area, string> = { menu: 'restaurant', offers: 'sell', tables: 'table_restaurant', team: 'group', settings: 'settings' };

const ENTITY_AREA: Record<string, Area> = {
  menu_items: 'menu',
  categories: 'menu',
  offers: 'offers',
  tables: 'tables',
  restaurant_users: 'team',
  restaurants: 'settings',
};

export const areaOf = (entity: string): Area | null => ENTITY_AREA[entity] ?? null;

/** Columns that change as a side effect and say nothing a person did on purpose. */
const NOISE = new Set(['sort_order', 'updated_at', 'created_at', 'qr_token', 'restaurant_id', 'id', 'redeemed_count', 'invited_by', 'user_id']);

type Vars = Record<string, string | number>;

export interface DescribeBase {
  t: (key: MessageKey, vars?: Vars) => string;
  currency: (amount: number) => string;
  /** A readable date for an ISO time. */
  date: (iso: string) => string;
  /** "a, b and c" in the person's language. */
  list: (items: string[]) => string;
}

export type DetailRows =
  | { mode: 'diff'; rows: { field: string; before: string | null; after: string | null }[] }
  | { mode: 'values'; rows: { field: string; value: string | null }[] };

export interface Described {
  area: Area | null;
  text: string;
  /** A change of order only (dragging dishes about). Runs of these from one person collapse into one line. */
  reorder: boolean;
  /** Nothing a person did (a counter ticking up): left out of the list. */
  hidden: boolean;
  details: DetailRows;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isDiff = (v: unknown): v is { from?: unknown; to?: unknown } => isRecord(v) && ('from' in v || 'to' in v);

const MAX_RAW = 200;

/** A value as the curious see it in the details: text as is, anything else as compact JSON, cut short. */
export function rawText(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  let text: string;
  if (typeof value === 'string') text = value;
  else {
    try {
      text = JSON.stringify(value) ?? String(value);
    } catch {
      text = String(value);
    }
  }
  return text.length > MAX_RAW ? `${text.slice(0, MAX_RAW)}…` : text;
}

function detailsOf(entry: AuditEntry, changes: Record<string, unknown>): DetailRows {
  const entries = Object.entries(changes).filter(([key]) => key !== '_label');
  if (entry.action === 'update' && entries.some(([, v]) => isDiff(v))) {
    return {
      mode: 'diff',
      rows: entries.map(([field, v]) => (isDiff(v) ? { field, before: rawText(v.from), after: rawText(v.to) } : { field, before: null, after: rawText(v) })),
    };
  }
  return { mode: 'values', rows: entries.map(([field, v]) => ({ field, value: rawText(v) })) };
}

/** Maps a column to the words for it ("price", "GST rate"). A column nobody planned for is shown as its own name. */
const FIELD_KEY: Record<string, MessageKey> = {
  name: 'adminOrders.activity.fieldName.name',
  display_name: 'adminOrders.activity.fieldName.name',
  description: 'adminOrders.activity.fieldName.description',
  price: 'adminOrders.activity.fieldName.price',
  dietary: 'adminOrders.activity.fieldName.dietary',
  is_available: 'adminOrders.activity.fieldName.availability',
  is_popular: 'adminOrders.activity.fieldName.popular',
  category_id: 'adminOrders.activity.fieldName.category',
  image_url: 'adminOrders.activity.fieldName.photo',
  spice_level: 'adminOrders.activity.fieldName.spice',
  prep_minutes: 'adminOrders.activity.fieldName.prep',
  // Sizes, extras and tags: the words live with the menu editor's messages (adminCatalog), which this lane owns.
  options: 'adminCatalog.activity.fieldOptions',
  badges: 'adminCatalog.activity.fieldBadges',
  // "Show on the menu": a dish kept off the guest menu that can still be a combo's part.
  is_listed: 'adminCatalog.activity.fieldListed',
  translations: 'adminOrders.activity.fieldName.translations',
  code: 'adminOrders.activity.fieldName.code',
  title: 'adminOrders.activity.fieldName.title',
  percent_off: 'adminOrders.activity.fieldName.discount',
  min_subtotal: 'adminOrders.activity.fieldName.minOrder',
  max_discount: 'adminOrders.activity.fieldName.maxDiscount',
  is_active: 'adminOrders.activity.fieldName.status',
  starts_at: 'adminOrders.activity.fieldName.startDate',
  ends_at: 'adminOrders.activity.fieldName.endDate',
  max_redemptions: 'adminOrders.activity.fieldName.usageLimit',
  // The rule of an offer: percent or buy X get Y, the counts, what it counts, and whether it applies by itself (the words live with the offer editor's messages).
  kind: 'adminCatalog.activity.fieldOfferType',
  buy_qty: 'adminCatalog.activity.fieldBuyQty',
  get_qty: 'adminCatalog.activity.fieldGetQty',
  scope_kind: 'adminCatalog.activity.fieldScope',
  scope_category_id: 'adminCatalog.activity.fieldScope',
  scope_item_ids: 'adminCatalog.activity.fieldScope',
  auto_apply: 'adminCatalog.activity.fieldAuto',
  slug: 'adminOrders.activity.fieldName.link',
  logo_url: 'adminOrders.activity.fieldName.logo',
  brand_seed: 'adminOrders.activity.fieldName.colour',
  currency: 'adminOrders.activity.fieldName.currency',
  tax_rate_bps: 'adminOrders.activity.fieldName.gst',
  enabled_locales: 'adminOrders.activity.fieldName.languages',
  default_locale: 'adminOrders.activity.fieldName.defaultLanguage',
  timezone: 'adminOrders.activity.fieldName.timezone',
  require_table_token: 'adminOrders.activity.fieldName.tableLinks',
  role: 'adminOrders.activity.fieldName.role',
  email: 'adminOrders.activity.fieldName.email',
  seats: 'adminOrders.activity.fieldName.seats',
  label: 'adminOrders.activity.fieldName.tableLabel',
  table_number: 'adminOrders.activity.fieldName.tableNumber',
};

const ROLE_KEY = {
  owner: 'adminOrders.activity.role.owner',
  manager: 'adminOrders.activity.role.manager',
  kitchen: 'adminOrders.activity.role.kitchen',
  waiter: 'adminOrders.activity.role.waiter',
} as const;

const S = (name: string) => `adminOrders.activity.s.${name}` as MessageKey;

/** What a handler is given about one change. */
interface Facts {
  base: DescribeBase;
  actor: string;
  action: string;
  /** The record's name, or null when the entry did not carry one. */
  label: string | null;
  diff: Record<string, { from?: unknown; to?: unknown }>;
  /** The changed columns that matter (no noise). */
  cols: string[];
  row: Record<string, unknown>;
}

const text = (value: unknown): string => (typeof value === 'string' && value.trim() ? value.trim() : '');

function fieldsList(f: Facts): string {
  // Several columns can share one name (the three that say what an offer counts), and a name is said once.
  const names = [...new Set(f.cols.map((c) => (FIELD_KEY[c] ? f.base.t(FIELD_KEY[c]) : c.replace(/_/g, ' '))))];
  return f.base.list(names);
}

const humanName = (f: Facts, fallbackKey: MessageKey) => f.label ?? f.base.t(fallbackKey);

/** "Table 4" in the person's language, whatever language the database wrote it in. */
function tableName(label: string | null, base: DescribeBase): string | null {
  const m = label?.match(/^Table (\d+)$/);
  if (!m) return label;
  return Number(m[1]) === 0 ? base.t('ticket.parcel') : base.t('ticket.table', { n: Number(m[1]) });
}

const money = (base: DescribeBase, v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? base.currency(v) : typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? base.currency(Number(v)) : String(v ?? ''));
const percent = (v: unknown) => (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '') ? `${Number(v)}%` : String(v ?? ''));
const gstPercent = (v: unknown) => (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '') ? `${Number(v) / 100}%` : String(v ?? ''));
const flag = (v: unknown): boolean | null => (v === true ? true : v === false ? false : null);

const listLength = (value: unknown): number => (Array.isArray(value) ? value.length : 0);

/** True when a recorded list of option groups holds a linked dish (a combo's part): a choice with an `itemId`. Any other shape says no. */
const hasLinkedDish = (value: unknown): boolean =>
  Array.isArray(value) && value.some((group) => isRecord(group) && Array.isArray(group.choices) && group.choices.some((choice) => isRecord(choice) && typeof choice.itemId === 'string' && choice.itemId !== ''));

/** The tags in a recorded value, as the words a guest sees ("Best seller and New"). A value that is not a list of known tags says nothing. */
function tagNames(f: Facts, value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((badge): badge is DishBadge => typeof badge === 'string' && badge in BADGE_KEY).map((badge) => f.base.t(BADGE_KEY[badge]));
}

function menuItem(f: Facts): string | null {
  const { t } = f.base;
  const label = humanName(f, 'adminOrders.activity.thing.record');
  if (f.action === 'insert') return t(S('dishAdded'), { actor: f.actor, label });
  if (f.action === 'delete') return t(S('dishRemoved'), { actor: f.actor, label });
  if (f.action !== 'update') return null;
  if (f.cols.length !== 1) return t(S('dishFields'), { actor: f.actor, label, fields: fieldsList(f) });
  const col = f.cols[0];
  const d = f.diff[col];
  switch (col) {
    case 'name':
      return t(S('dishRenamed'), { actor: f.actor, from: text(d.from) || label, to: text(d.to) || label });
    case 'price':
      return t(S('dishPrice'), { actor: f.actor, label, from: money(f.base, d.from), to: money(f.base, d.to) });
    case 'is_available':
      return flag(d.to) === false ? t(S('dishSoldOut'), { actor: f.actor, label }) : flag(d.to) === true ? t(S('dishAvailable'), { actor: f.actor, label }) : null;
    case 'is_popular':
      return flag(d.to) === true ? t(S('dishPopularOn'), { actor: f.actor, label }) : flag(d.to) === false ? t(S('dishPopularOff'), { actor: f.actor, label }) : null;
    case 'category_id':
      return t(S('dishMoved'), { actor: f.actor, label });
    case 'translations':
      return t(S('dishTranslations'), { actor: f.actor, label });
    // Sizes and extras and tags are lists: a sentence about what happened, never the raw JSON (that stays in the details).
    case 'is_listed':
      return flag(d.to) === true ? t('adminCatalog.activity.listedOn', { actor: f.actor, label }) : flag(d.to) === false ? t('adminCatalog.activity.listedOff', { actor: f.actor, label }) : null;
    case 'options': {
      // A combo's parts are linked dishes: say it became a combo, stopped being one, or had its dishes changed (never the JSON of the groups).
      const wasCombo = hasLinkedDish(d.from);
      const isCombo = hasLinkedDish(d.to);
      if (wasCombo || isCombo) return t(!wasCombo ? 'adminCatalog.activity.comboMade' : !isCombo ? 'adminCatalog.activity.comboUnmade' : 'adminCatalog.activity.comboChanged', { actor: f.actor, label });
      const before = listLength(d.from);
      const after = listLength(d.to);
      const key = after === 0 ? 'adminCatalog.activity.optionsRemoved' : before === 0 ? 'adminCatalog.activity.optionsAdded' : 'adminCatalog.activity.optionsChanged';
      return t(key, { actor: f.actor, label });
    }
    case 'badges': {
      const names = tagNames(f, d.to);
      return names.length > 0 ? t('adminCatalog.activity.tagsSet', { actor: f.actor, label, tags: f.base.list(names) }) : t('adminCatalog.activity.tagsCleared', { actor: f.actor, label });
    }
    default:
      return t(S('dishFields'), { actor: f.actor, label, fields: fieldsList(f) });
  }
}

function category(f: Facts): string | null {
  const { t } = f.base;
  const label = humanName(f, 'adminOrders.activity.thing.record');
  if (f.action === 'insert') return t(S('categoryAdded'), { actor: f.actor, label });
  if (f.action === 'delete') return t(S('categoryRemoved'), { actor: f.actor, label });
  if (f.action !== 'update') return null;
  if (f.cols.length === 1 && f.cols[0] === 'name') {
    const d = f.diff.name;
    return t(S('categoryRenamed'), { actor: f.actor, from: text(d.from) || label, to: text(d.to) || label });
  }
  if (f.cols.length === 1 && f.cols[0] === 'translations') return t(S('categoryTranslations'), { actor: f.actor, label });
  return t(S('categoryFields'), { actor: f.actor, label, fields: fieldsList(f) });
}

/** The columns that say what an offer counts, and the counts of a buy X get Y offer. They change together, so one sentence covers all of them. */
const OFFER_SCOPE_COLS = new Set(['scope_kind', 'scope_category_id', 'scope_item_ids']);
const OFFER_COUNT_COLS = new Set(['buy_qty', 'get_qty']);

function offer(f: Facts): string | null {
  const { t } = f.base;
  const label = humanName(f, 'adminOrders.activity.thing.record');
  if (f.action === 'insert') return t(S('offerAdded'), { actor: f.actor, label });
  if (f.action === 'delete') return t(S('offerRemoved'), { actor: f.actor, label });
  if (f.action !== 'update') return null;
  if (f.cols.length === 1) {
    const col = f.cols[0];
    const d = f.diff[col];
    if (col === 'is_active' && flag(d.to) !== null) return t(flag(d.to) ? S('offerOn') : S('offerOff'), { actor: f.actor, label });
    if (col === 'percent_off') return t(S('offerPercent'), { actor: f.actor, label, from: percent(d.from), to: percent(d.to) });
    if (col === 'translations') return t(S('offerTranslations'), { actor: f.actor, label });
    if (col === 'auto_apply' && flag(d.to) !== null) return t(flag(d.to) ? 'adminCatalog.activity.offerAutoOn' : 'adminCatalog.activity.offerAutoOff', { actor: f.actor, label });
  }
  // The kind of the offer changed (with the counts and what it counts that go with it): one sentence about the new kind, never a list of columns.
  const kind = f.diff.kind?.to;
  if (f.cols.includes('kind') && (kind === 'buy_get' || kind === 'percent') && f.cols.every((c) => c === 'kind' || c === 'percent_off' || OFFER_COUNT_COLS.has(c) || OFFER_SCOPE_COLS.has(c))) {
    return t(kind === 'buy_get' ? 'adminCatalog.activity.offerBecameBuyGet' : 'adminCatalog.activity.offerBecamePercent', { actor: f.actor, label });
  }
  if (f.cols.length > 0 && f.cols.every((c) => OFFER_SCOPE_COLS.has(c))) return t('adminCatalog.activity.offerScope', { actor: f.actor, label });
  if (f.cols.length > 0 && f.cols.every((c) => OFFER_COUNT_COLS.has(c))) return t('adminCatalog.activity.offerQuantities', { actor: f.actor, label });
  return t(S('offerFields'), { actor: f.actor, label, fields: fieldsList(f) });
}

function table(f: Facts): string | null {
  const { t } = f.base;
  const label = tableName(f.label, f.base) ?? t('adminOrders.activity.thing.record');
  if (f.action === 'insert') return t(S('tableAdded'), { label });
  if (f.action === 'delete') return t(S('tableRemoved'), { label });
  if (f.action !== 'update') return null;
  if (f.cols.length === 1) {
    const col = f.cols[0];
    // The secret itself is never logged, only the moment it changed.
    if (col === 'qr_rotated_at') return t(S('tableRotated'), { label });
    if (col === 'is_active' && flag(f.diff[col].to) !== null) return t(flag(f.diff[col].to) ? S('tableOn') : S('tableOff'), { label });
  }
  const cols = f.cols.filter((c) => c !== 'qr_rotated_at');
  return t(S('tableFields'), { label, fields: fieldsList({ ...f, cols: cols.length > 0 ? cols : f.cols }) });
}

function member(f: Facts): string | null {
  const { t } = f.base;
  const label = f.label ?? t('adminOrders.activity.thing.record');
  const roleName = (value: unknown) => (typeof value === 'string' && value in ROLE_KEY ? t(ROLE_KEY[value as keyof typeof ROLE_KEY]) : String(value ?? ''));
  if (f.action === 'insert') return t(S('memberAdded'), { label, role: roleName(f.row.role) });
  if (f.action === 'delete') return t(S('memberRemoved'), { label });
  if (f.action !== 'update') return null;
  if (f.cols.length === 1) {
    const col = f.cols[0];
    const d = f.diff[col];
    if (col === 'role') return t(S('memberRole'), { label, role: roleName(d.to) });
    if (col === 'is_active' && flag(d.to) !== null) return t(flag(d.to) ? S('memberOn') : S('memberOff'), { label });
  }
  return t(S('memberFields'), { label, fields: fieldsList(f) });
}

function settings(f: Facts): string | null {
  const { t } = f.base;
  const label = humanName(f, 'adminOrders.activity.thing.record');
  if (f.action === 'insert') return t(S('settingsCreated'), { actor: f.actor, label });
  if (f.action === 'delete') return t(S('settingsRemoved'), { actor: f.actor, label });
  if (f.action !== 'update') return null;
  if (f.cols.length === 1) {
    const col = f.cols[0];
    const d = f.diff[col];
    switch (col) {
      case 'name':
        return t(S('settingsName'), { actor: f.actor, from: text(d.from) || label, to: text(d.to) || label });
      case 'tax_rate_bps':
        return t(S('settingsGst'), { actor: f.actor, from: gstPercent(d.from), to: gstPercent(d.to) });
      case 'currency':
        return t(S('settingsCurrency'), { actor: f.actor, from: String(d.from ?? ''), to: String(d.to ?? '') });
      case 'timezone':
        return t(S('settingsTimezone'), { actor: f.actor, from: String(d.from ?? ''), to: String(d.to ?? '') });
      case 'logo_url':
        return t(S('settingsLogo'), { actor: f.actor });
      case 'brand_seed':
        return t(S('settingsColour'), { actor: f.actor });
      case 'enabled_locales':
      case 'default_locale':
        return t(S('settingsLanguages'), { actor: f.actor });
      case 'require_table_token':
        return flag(d.to) === null ? null : t(flag(d.to) ? S('settingsTokenOn') : S('settingsTokenOff'), { actor: f.actor });
    }
  }
  return t(S('settingsFields'), { actor: f.actor, fields: fieldsList(f) });
}

const HANDLERS: Record<string, (f: Facts) => string | null> = {
  menu_items: menuItem,
  categories: category,
  offers: offer,
  tables: table,
  restaurant_users: member,
  restaurants: settings,
};

/** The sentence that fits any change, for a record or action nobody planned for. */
function generic(f: Facts, entity: string): string {
  const { t } = f.base;
  const thing = f.label ?? (entity ? entity.replace(/_/g, ' ') : t('adminOrders.activity.thing.record'));
  if (f.action === 'insert') return t(S('genericAdded'), { actor: f.actor, thing });
  if (f.action === 'delete') return t(S('genericRemoved'), { actor: f.actor, thing });
  return t(S('generic'), { actor: f.actor, thing });
}

/**
 * Entries written before the log named its records carry no `_label`, but an added or removed record still holds its own name, code
 * or email, and an edit that renamed it holds the new one. Better than "a record".
 */
function labelFromRow(changes: Record<string, unknown>): string | null {
  const valueOf = (v: unknown) => (isDiff(v) ? v.to : v);
  for (const key of ['name', 'code', 'display_name', 'email']) {
    const value = valueOf(changes[key]);
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  const number = valueOf(changes.table_number);
  return typeof number === 'number' ? `Table ${number}` : null;
}

/**
 * One entry as a sentence, its area, and the raw before and after. `actor` is how the person is named in the sentence
 * ("Asha", or "Someone" when the log did not record who).
 */
export function describeEntry(entry: AuditEntry, base: DescribeBase, actor: string): Described {
  const entity = typeof entry.entity === 'string' ? entry.entity : '';
  const area = areaOf(entity);
  const changes = isRecord(entry.changes) ? entry.changes : {};
  try {
    const label = text(changes._label) || labelFromRow(changes);
    const diff: Facts['diff'] = {};
    if (entry.action === 'update') for (const [key, value] of Object.entries(changes)) if (key !== '_label' && isDiff(value)) diff[key] = value;
    const changed = Object.keys(diff);
    const cols = changed.filter((c) => !NOISE.has(c));
    const facts: Facts = { base, actor, action: String(entry.action), label, diff, cols, row: changes };
    const details = detailsOf(entry, changes);
    const reorderOnly = entry.action === 'update' && changed.length > 0 && cols.length === 0 && changed.includes('sort_order');
    const noiseOnly = entry.action === 'update' && changed.length > 0 && cols.length === 0 && !reorderOnly;

    if (noiseOnly) return { area, text: generic(facts, entity), reorder: false, hidden: true, details };
    if (reorderOnly) {
      const key = entity === 'categories' ? S('categoryReordered') : S('dishReordered');
      return { area, text: base.t(key, { actor }), reorder: true, hidden: false, details };
    }
    const handler = HANDLERS[entity];
    const sentence = handler ? handler(facts) : null;
    return { area, text: sentence ?? generic(facts, entity), reorder: false, hidden: false, details };
  } catch {
    return {
      area,
      text: base.t(S('generic'), { actor, thing: base.t('adminOrders.activity.thing.record') }),
      reorder: false,
      hidden: false,
      details: { mode: 'values', rows: [] },
    };
  }
}
