// Typed service contracts for everything the UI reads or writes. Pages depend on these, never on Supabase directly,
// so the data source can change underneath them: today a direct-table adapter (interim) and a deterministic demo
// adapter; Phase 3 swaps in RPCs and Realtime without touching a page.
//
// Contracts grow with each redesigned page (menu now; cart, orders, kitchen and admin as those pages are built).
import type { Locale, LocalizedText } from '@/i18n/types';

/** FSSAI marker. `null` means the data source doesn't say, and the UI shows no badge rather than guessing. */
export type Dietary = 'veg' | 'non_veg' | 'egg';

export interface RestaurantInfo {
  id: string;
  slug: string;
  name: string;
  logoUrl: string | null;
  currency: string;
  /** GST in basis points: 500 = 5%. */
  taxRateBps: number;
  defaultLocale: Locale;
  enabledLocales: Locale[];
  /** Brand colour for the runtime theme; `null` uses the app default. */
  brandSeed: string | null;
  /** `free` is a QR menu only; `pro` has everything. */
  plan: Plan;
  /** What the guest portal may offer here. Without `ordering` it shows the menu and nothing else. */
  features: { ordering: boolean; /** Guests may rate the restaurant (the `reviews` module is on). */ reviews?: boolean };
  /** Where "Post on Google" sends a guest: Google's own write-a-review page for this restaurant. `null` or missing: no Google button. */
  googleReviewUrl?: string | null;
}

export type Plan = 'free' | 'pro';

export interface TableRef {
  id: string;
  /** 0 is the virtual parcel (takeaway) table. */
  number: number;
  isParcel: boolean;
}

/**
 * How one language of a dish, category or offer stands for the owner (the worst of its fields):
 *   manual   the owner wrote it; it is never overwritten
 *   auto     translated automatically; the owner may correct it (then it becomes manual)
 *   pending  waiting to be translated; guests read the original text meanwhile
 *   failed   could not be translated (the owner can try again); guests read the original text
 *   skipped  no translation engine handles this language
 * A language with no entry has no text and nothing queued (for example automatic translation is off).
 */
export type TranslationState = 'manual' | 'auto' | 'pending' | 'failed' | 'skipped';
export type TranslationStates = Partial<Record<Locale, TranslationState>>;

export interface TranslationStatus {
  enabled: boolean;
  /** Waiting or being translated right now. */
  pending: number;
  /** Given up on (the owner can try again). */
  failed: number;
}

/** A tag on a dish. "Popular" is the separate `isPopular` flag and stays that way. At most 3 per dish (docs/menu/PROGRESS.md, decisions). */
export type DishBadge = 'best_seller' | 'chef_special' | 'new' | 'must_try' | 'todays_special' | 'combo' | 'thali';

/** One thing a guest can pick on a dish: a size, an extra. `delta` rupees are added to the dish's price. */
export interface ItemOptionChoice {
  /** 4 to 12 characters of a-z0-9, unique across all groups and choices of the dish. */
  id: string;
  name: LocalizedText;
  /** Rupees to add, 0 to 10000, at most 2 decimals. */
  delta: number;
  /** False: sold out (shown, not selectable). */
  available: boolean;
  /** Pre-selected when the sheet opens. */
  isDefault?: boolean;
  /**
   * A combo part: this choice stands for an existing dish of the same restaurant (docs/menu/combo-spec.md). `name` is then only a cache of the dish's names;
   * the guest menu and the order snapshot carry the dish's live names, `imageUrl` and `dietary` instead, and `available` also needs the dish to be on sale.
   */
  itemId?: string;
  /** How many of the linked dish this choice includes, 1 to 10 (1 when absent). Only with `itemId`. */
  qty?: number;
  /** Resolved by the guest menu for a linked choice; never stored. */
  imageUrl?: string | null;
  dietary?: Dietary | null;
}

/** A group of choices on a dish ("Size", "Extras", "Choose your sabzi"). A group is required exactly when `min >= 1`. */
export interface ItemOptionGroup {
  id: string;
  name: LocalizedText;
  /** `single`: at most one choice (`max` is 1). `multi`: `min` to `max` choices. */
  kind: 'single' | 'multi';
  min: number;
  max: number;
  choices: ItemOptionChoice[];
}

/** What was chosen on an order line, a snapshot of the names and prices at order time. */
export interface OrderLineOption {
  groupId: string;
  groupName: LocalizedText;
  choiceId: string;
  choiceName: LocalizedText;
  delta: number;
  /** A combo part: the dish this choice stood for, and how many of it (1 when absent). Counting by dish uses these (docs/menu/combo-spec.md, section 5). */
  itemId?: string;
  qty?: number;
}

/** What `menu.bulkUpdate` changes on many dishes at once. Copying sizes and extras to other dishes sends `options` (replacing the target dishes' options). */
export interface MenuBulkPatch {
  isAvailable?: boolean;
  isPopular?: boolean;
  categoryId?: string;
  options?: ItemOptionGroup[];
  badges?: DishBadge[];
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name: LocalizedText;
  description: LocalizedText;
  /** Rupees (or the restaurant's currency units), tax excluded. For a dish with sizes this is the cheapest size. */
  price: number;
  /** Add-ons, sizes and "choose one" groups. Empty when the dish has none. */
  options: ItemOptionGroup[];
  /** Tags such as Best seller. Empty when none. */
  badges: DishBadge[];
  imageUrl: string | null;
  dietary: Dietary | null;
  isAvailable: boolean;
  /** False: kept off the guest menu and not orderable on its own, still usable as a combo part ("Show on the menu" off). Absent means true. */
  isListed?: boolean;
  isPopular: boolean;
  /** 0 (mild) to 3 (very hot); `null` or absent when the restaurant does not say. */
  spiceLevel?: 0 | 1 | 2 | 3 | null;
  /** Typical minutes from order to table; `null` or absent when unknown. */
  prepMinutes?: number | null;
  /** Read-only: where each language stands (see TranslationState). Absent for the demo restaurant and for a dish not yet saved. */
  translationState?: TranslationStates;
}

export interface MenuCategory {
  id: string;
  name: LocalizedText;
  sortOrder: number;
  /** The glyph on this category's tab in the guest menu (a name from `CATEGORY_ICONS`, src/lib/menu/category-icons.ts). `null` or absent: chosen from the name. */
  icon?: string | null;
  items: MenuItem[];
  /** Read-only: where each language of the category name stands. */
  translationState?: TranslationStates;
}

/** Outcome of scanning a QR link: `/r/{slug}?menu=v2&table=5`, `?table=parcel`, or no table at all. */
export type EntryResult =
  | { status: 'ok'; restaurant: RestaurantInfo; table: TableRef | null }
  | { status: 'invalid-table'; restaurant: RestaurantInfo }
  | { status: 'inactive'; restaurant: RestaurantInfo }
  | { status: 'not-found' };

export interface MenuService {
  /** `token` is the secret in a table's printed QR link (`&t=`); a wrong one is refused, and some restaurants require it. */
  resolveEntry(slug: string, tableParam: string | null, token?: string | null): Promise<EntryResult>;
  getMenu(restaurantId: string): Promise<MenuCategory[]>;
  getOffers(restaurantId: string): Promise<Offer[]>;
}

// ── Staff sign-in ──────────────────────────────────────────────────────────────────────────────────────────────────

export type StaffRole = 'owner' | 'manager' | 'kitchen' | 'waiter';

/** One restaurant a person works for, and as what. */
export interface Membership {
  restaurantId: string;
  slug: string;
  name: string;
  role: StaffRole;
}

export interface StaffSession {
  userId: string;
  /** Primary login identifier shown in UI (email ID when provided, otherwise 10-digit mobile; never synthetic internal email). */
  email: string;
  /** Primary login identifier (mirrors `email` when populated). */
  loginId?: string;
  /** Normalized 10-digit mobile number when available. */
  mobile?: string | null;
  /** The role at the restaurant being worked in; `null` when the person belongs to no restaurant. */
  role: StaffRole | null;
  /** The restaurant being worked in. A person who belongs to several chooses one (see `memberships`). */
  restaurantId: string | null;
  isDemo: boolean;
  /** Every restaurant this person works for (a chain owner has several). Absent for demo accounts. */
  memberships?: Membership[];
}

export type SignInFailure = 'invalid-credentials' | 'not-staff' | 'rate-limited' | 'network' | 'unknown';

export type SignInResult = { ok: true; session: StaffSession } | { ok: false; reason: SignInFailure };

// ── Ordering ───────────────────────────────────────────────────────────────────────────────────────────────────────

export type OrderStatus = 'pending' | 'accepted' | 'preparing' | 'ready' | 'completed' | 'cancelled';
export type PaymentMethod = 'cash' | 'upi';

/** Which dishes a buy-X-get-Y offer counts. */
export type OfferScope = { type: 'all' } | { type: 'category'; categoryId: string } | { type: 'items'; itemIds: string[] };

/** A promo the restaurant runs. Percent off the subtotal, or buy X get Y (the cheapest Y of every X + Y eligible units are free, scaled by `percentOff`), optionally with a minimum order and a cap. Rules: docs/menu/offer-rules-spec.md Part 2. */
export interface Offer {
  code: string;
  title: LocalizedText;
  description: LocalizedText;
  /** For `buy_get`: the share of the free units' price that is taken off (100 = free). */
  percentOff: number;
  minSubtotal: number;
  maxDiscount: number | null;
  /** `percent` when absent. */
  kind?: 'percent' | 'buy_get';
  /** `buy_get` only: buy `buyQty`, get `getQty`. */
  buyQty?: number | null;
  getQty?: number | null;
  /** `buy_get` only; the whole basket when absent. */
  scope?: OfferScope;
  /** Applies without a code (the best discount of the automatic offers and the typed code wins). */
  autoApply?: boolean;
  /** ISO time the offer was made: the tie-break between equal discounts (older wins). */
  createdAt?: string;
  /** Admin only. A switched-off offer is not shown to guests and cannot be applied. Absent means on. */
  isActive?: boolean;
  /** Admin only. ISO times between which the offer runs; `null` or absent means no limit on that side. */
  startsAt?: string | null;
  endsAt?: string | null;
  /** Admin only. How many orders may use it in total; `null` or absent means unlimited. */
  maxRedemptions?: number | null;
  redeemedCount?: number;
  /** Admin only, read-only: where each language of the title and description stands. */
  translationState?: TranslationStates;
}

/** One dish in a cart or an order, snapshotted so the name and price shown never change under the guest. */
export interface OrderLine {
  /**
   * The line's identity. In a cart: the dish id for a dish without options, `${dishId}:${sorted choice ids joined by "."}` with options
   * (`lineKey` in src/lib/menu/options.ts). On a placed order from the live server: the `order_items` row id.
   */
  itemId: string;
  /** The dish this line is for (null once the dish has been deleted). The cart always sets it. */
  menuItemId?: string | null;
  /** The dish's category, for category-scoped offers. Set in the cart; not stored on orders. */
  categoryId?: string;
  name: LocalizedText;
  /** The price of ONE unit, including the chosen options. */
  price: number;
  quantity: number;
  dietary: Dietary | null;
  imageUrl: string | null;
  /** The chosen sizes and extras (a snapshot). Empty for a dish without options. */
  options: OrderLineOption[];
}

/** The offer an order got, kept on the order so a receipt can say what it was even if the owner edits or deletes the offer later. */
export interface AppliedOffer {
  code: string;
  title: LocalizedText;
  kind: 'percent' | 'buy_get';
  /** True when it applied without the guest typing its code. */
  auto: boolean;
}

export interface OrderTotals {
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  taxRateBps: number;
}

export interface Order {
  id: string;
  /** Short number the guest and the kitchen both read, e.g. "1042". */
  number: string;
  status: OrderStatus;
  /** ISO timestamp. */
  createdAt: string;
  table: TableRef | null;
  lines: OrderLine[];
  totals: OrderTotals;
  paymentMethod: PaymentMethod;
  /** Notes for the kitchen. Empty when none, or when the restaurant's backend cannot store them yet. */
  instructions: string;
  promoCode: string | null;
  /** Which offer was applied (a snapshot): its code, title, kind, and whether it applied automatically. Null when none. */
  offer?: AppliedOffer | null;
  /** ISO time the kitchen accepted it, when it did. */
  acceptedAt?: string | null;
  /** ISO time it was served or cancelled. */
  closedAt?: string | null;
  /** Kitchen has paused it (a missing ingredient, a question for the guest). */
  onHold?: boolean;
  /** itemIds the cook has ticked off on the prep checklist. */
  prepChecked?: string[];
  /** Who ordered. Only the back office receives this; the guest and kitchen screens never do. */
  guest?: { name: string | null; mobile: string | null } | null;
}

/** What this device remembers about an order it placed (the order itself lives on the server). */
export interface KnownOrder {
  id: string;
  tableNumber: number | null;
  placedAt: string;
}

export interface PlaceOrderInput {
  restaurant: RestaurantInfo;
  table: TableRef | null;
  lines: OrderLine[];
  instructions: string;
  offer: Offer | null;
  paymentMethod: PaymentMethod;
  guest: { name: string; mobile: string } | null;
  /** The same key sent twice must create one order. */
  idempotencyKey: string;
}

export type PlaceOrderResult =
  | { ok: true; order: Order }
  | { ok: false; reason: 'empty' | 'unavailable' | 'network' | 'rejected' };

export interface OrdersService {
  placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult>;
  getOrder(restaurant: RestaurantInfo, known: KnownOrder): Promise<Order | null>;
  listOrders(restaurant: RestaurantInfo, known: KnownOrder[]): Promise<Order[]>;
  /** Calls `onChange` with fresh orders whenever any of them change. Returns the unsubscribe. */
  watchOrders(restaurant: RestaurantInfo, known: KnownOrder[], onChange: (orders: Order[]) => void): () => void;
}

export type WaiterResult = { ok: true } | { ok: false; reason: 'throttled' | 'network' };

export interface WaiterService {
  call(restaurant: RestaurantInfo, table: TableRef): Promise<WaiterResult>;
}

// ── Guest reviews ──────────────────────────────────────────────────────────────────────────────────────────────────

export interface GuestReviewInput {
  /** 1 to 5. */
  rating: number;
  comment: string;
  name: string;
  /** The table the guest scanned: a review needs a real one. */
  table: TableRef;
  /** The order this review is about, when the guest has one. */
  orderId?: string | null;
}

export type SubmitReviewResult = { ok: true; id: string } | { ok: false; reason: 'invalid' | 'unavailable' | 'throttled' | 'network' };

export interface GuestReviewService {
  submit(restaurant: RestaurantInfo, input: GuestReviewInput): Promise<SubmitReviewResult>;
  /** Records that the guest opened Google's review page (never that they posted: only the guest and Google know that). */
  markOpenedGoogle(restaurant: RestaurantInfo, reviewId: string): Promise<void>;
  /** The guest's own answer to "Did you post it on Google?" after coming back. It is their word, not Google's, and the back office says so. */
  markPostedGoogle(restaurant: RestaurantInfo, reviewId: string): Promise<void>;
}

/** What the current restaurant's backend can really do, so the UI only offers what works. */
export interface ServiceCapabilities {
  /** Notes for the kitchen can be stored with the order. */
  specialInstructions: boolean;
  promoCodes: boolean;
  waiterCalls: boolean;
  /** A guest may order without leaving a name and mobile number. */
  anonymousOrders: boolean;
}

export interface Services {
  menu: MenuService;
  orders: OrdersService;
  /** `null` when the restaurant's backend has no waiter-call support yet. */
  waiter: WaiterService | null;
  /** `null` when the restaurant's backend has no review support yet. */
  reviews: GuestReviewService | null;
  kitchen: KitchenService;
  /** `null` until the restaurant's backend supports the admin tools (Phase 3 for live restaurants). */
  admin: AdminService | null;
  capabilities: ServiceCapabilities;
}

// ── Kitchen display ────────────────────────────────────────────────────────────────────────────────────────────────────

export interface WaiterCall {
  id: string;
  tableNumber: number;
  /** ISO time. */
  createdAt: string;
  acknowledgedAt: string | null;
}

/** Everything the kitchen screen shows, delivered together so the board, the alerts and the history never disagree. */
export interface KitchenSnapshot {
  /** Orders still being worked, oldest first. */
  active: Order[];
  /** Served and cancelled orders, newest first. */
  history: Order[];
  /** Calls nobody has acknowledged yet, oldest first. */
  waiterCalls: WaiterCall[];
  /**
   * `false` while a service that keeps closed orders out of the live board (the incremental kitchen) has not yet loaded them: `history` then only holds what
   * closed while the screen was open, and the History view waits for the real list (see `loadHistory`). Absent or `true`: `history` is complete.
   */
  historyLoaded?: boolean;
}

export interface KitchenService {
  /** Calls `onChange` now and whenever anything changes. Returns the unsubscribe. The service owns how it stays fresh. */
  watch(restaurant: RestaurantInfo, onChange: (snapshot: KitchenSnapshot) => void): () => void;
  setStatus(restaurant: RestaurantInfo, orderId: string, status: OrderStatus): Promise<void>;
  setHold(restaurant: RestaurantInfo, orderId: string, onHold: boolean): Promise<void>;
  toggleChecked(restaurant: RestaurantInfo, orderId: string, itemId: string): Promise<void>;
  acknowledgeWaiter(restaurant: RestaurantInfo, callId: string): Promise<void>;
}

/**
 * What a kitchen service has when it keeps closed orders out of the live board (the incremental kitchen): the History view calls `loadHistory` when it opens, the
 * closed orders are then loaded and kept current, and the snapshot given to `watch`'s `onChange` says `historyLoaded: true`. It is deliberately NOT a method of
 * `KitchenService`: the demo and every service that always sends the history have no such method, and callers ask for it with `Partial<KitchenHistoryService>`.
 */
export interface KitchenHistoryService {
  loadHistory(restaurant: RestaurantInfo): Promise<void>;
}

// ── Admin ──────────────────────────────────────────────────────────────────────────────────────────────────────────────

export interface RestaurantSettings {
  name: string;
  slug: string;
  logoUrl: string | null;
  /** Brand colour, "#RRGGBB"; null uses the app default. */
  brandSeed: string | null;
  enabledLocales: Locale[];
  defaultLocale: Locale;
  currency: string;
  /** GST in basis points: 500 = 5%. */
  taxRateBps: number;
  /** IANA name, e.g. "Asia/Kolkata". "Today" on the dashboard means today in this zone. */
  timezone: string;
  /** When on, a table's QR link works only with its secret, so a guessed `?table=5` link is refused. */
  requireTableToken: boolean;
  /** Business details for invoices. All optional until the first invoice is issued. */
  legalName: string | null;
  /** 15-character GST number, e.g. "24ABCDE1234F1Z5". */
  gstin: string | null;
  addressLine: string | null;
  city: string | null;
  state: string | null;
  /** 6 digits. */
  pincode: string | null;
  /** 14 digits. */
  fssaiNumber: string | null;
  /** 1 to 3 capital letters or digits that start every invoice number; "INV" by default. */
  invoicePrefix: string;
  /** Google's write-a-review page for this restaurant (https), or null. Guests are sent here after rating. */
  googleReviewUrl: string | null;
}

/** One guest rating, or one the owner added by hand (`source: 'manual'`). A guest's own stars and words are never edited. */
export interface AdminReview {
  id: string;
  /** 1 to 5. */
  rating: number;
  comment: string | null;
  guestName: string | null;
  /** 0 is parcel; null for a manual entry. */
  tableNumber: number | null;
  source: 'guest' | 'manual';
  /** Private to the back office. */
  ownerNote: string | null;
  /** ISO time the guest rated (or the time the owner gave a manual entry). */
  reviewedAt: string;
  /** ISO time the guest opened Google's review page, or null. */
  googleOpenedAt: string | null;
  /** ISO time the guest said they posted it on Google (their own word), or null. */
  googlePostedAt: string | null;
}

/** What the owner can write. A guest row takes only `ownerNote`; a manual row takes everything. */
export interface ReviewDraft {
  /** Missing: a new manual entry. */
  id?: string;
  rating: number;
  comment: string;
  guestName: string;
  reviewedAt: string;
  ownerNote: string;
}

export interface AdminTable {
  /** 0 is the virtual parcel (takeaway) table. */
  number: number;
  isActive: boolean;
  /** Secret part of the table's QR link; rotating it invalidates every printed code. */
  qrToken: string;
  /** ISO time the current token was made. */
  qrRotatedAt: string;
  /** The name printed on the table's QR standee (at most 24 characters); `null` or missing prints "TABLE NO.<number>" (the parcel counter: "PARCEL"). */
  label?: string | null;
}

export interface StaffMember {
  id: string;
  userId?: string;
  name: string;
  email: string | null;
  mobile: string | null;
  loginId: string;
  role: StaffRole;
  isActive: boolean;
}

export interface DailyRevenue {
  /** "YYYY-MM-DD". */
  date: string;
  revenue: number;
  orders: number;
}

export interface AdminOverview {
  today: { orders: number; revenue: number; averageTicket: number; active: number };
  yesterday: { orders: number; revenue: number; averageTicket: number };
  /** Last 7 days including today, oldest first. */
  week: DailyRevenue[];
  recent: Order[];
}

/** Filters for the back office's order history. Everything is optional; an empty filter is "the newest orders". */
export interface OrderFilters {
  status?: OrderStatus[];
  /** ISO times: orders placed at or after `from` and before `to`. */
  from?: string;
  to?: string;
  /** A table number; 0 is the takeaway counter. */
  table?: number | null;
  payment?: PaymentMethod | null;
  /** Free text: an order number ("1042" or "#1042"), a guest's name or mobile, or a dish name. */
  query?: string;
  /** Page size, 1 to 200 (default 50). */
  limit?: number;
  /** The `createdAt` and `id` of the last order of the previous page. */
  before?: { createdAt: string; id: string } | null;
}

export interface OrderPage {
  /** Newest first. Each carries `guest`. */
  orders: Order[];
  hasMore: boolean;
  /** Over ALL orders that match the filter, not just this page. Cancelled orders add no revenue. */
  summary: { orders: number; revenue: number };
}

/** A row of a spreadsheet the owner uploads to fill the menu. `price` may be text such as "₹1,200". */
export interface MenuImportRow {
  category: string;
  name: string;
  description?: string;
  price: string | number;
  /** "veg", "non-veg" or "egg" (also "vegetarian", "non veg"); anything else leaves it unset. */
  dietary?: string;
  available?: boolean;
  popular?: boolean;
}

export interface MenuImportResult {
  categoriesCreated: number;
  created: number;
  updated: number;
  /** 1-based spreadsheet row and a stable reason: category-invalid, name-invalid, price-invalid or row-invalid. Good rows are kept. */
  errors: { row: number; reason: string }[];
}

/** One recorded change: who did what to which record. */
export interface AuditEntry {
  id: string;
  /** ISO time. */
  at: string;
  /** Email of the person, or null when it was not recorded. */
  actor: string | null;
  action: 'insert' | 'update' | 'delete';
  /** The record type: restaurants, restaurant_users, categories, menu_items, offers or tables. */
  entity: string;
  entityId: string | null;
  /** For an update, `{ column: { from, to } }`; for an insert or delete, the row. */
  changes: Record<string, unknown>;
}

/** A login ID (email ID when provided, otherwise 10-digit mobile) and a temporary password, shown once. */
export interface StaffCredentials {
  /** Primary login ID shown to the user: email ID when provided, otherwise the 10-digit mobile number. */
  loginId: string;
  /** Backward-compatible alias equal to `loginId` (never synthetic internal email). */
  email: string;
  /** Normalized 10-digit mobile number when available. */
  mobile: string | null;
  /** True when the user also has a real email address (distinct from synthetic mobile-only auth). */
  hasEmail?: boolean;
  password: string;
}

/** The result of inviting someone. Live restaurants cannot email yet, so the person is given an ID and a temporary password to share. */
export interface StaffInvite {
  members: StaffMember[];
  /** The login ID (email ID or 10-digit mobile) and a temporary password, shown once; the person chooses their own on first sign-in. `null` in the demo, and `null` for a person who already has an account: they are on the team and sign in with their own password. */
  credentials: StaffCredentials | null;
  /** True when the person already had an account, so no password was made. */
  existingAccount?: boolean;
}

/** The screens a restaurant can have. A "module" is one built screen; the kitchen display counts as one. */
export type ModuleKey = 'overview' | 'orders' | 'invoices' | 'menu' | 'offers' | 'reviews' | 'tables' | 'staff' | 'activity' | 'settings' | 'kitchen';

/** One module as one restaurant has it. The platform operator decides which are on, in what order, and under what name. */
export interface ModuleConfig {
  key: ModuleKey;
  isEnabled: boolean;
  sortOrder: number;
  /** The restaurant's own name for it, per language. Empty (or a missing language) means the standard name. */
  label: LocalizedText;
}

/** A GST tax invoice for one served order. The seller's details are copied onto it when it is issued, so later edits never change it. */
export interface Invoice {
  id: string;
  orderId: string;
  /** The order's number, e.g. "1042". */
  orderNumber: string;
  /** "INV/26-27/000012": prefix, financial year (April to March), running number. At most 16 characters. */
  number: string;
  fiscalYear: string;
  /** ISO time. */
  issuedAt: string;
  status: 'issued' | 'cancelled';
  cancelledAt: string | null;
  cancelReason: string | null;
  buyer: { name: string | null; mobile: string | null; gstin: string | null };
  totals: { subtotal: number; discount: number; taxableValue: number; cgst: number; sgst: number; igst: number; taxRateBps: number; total: number };
  paymentMethod: PaymentMethod;
  seller: { name: string; legalName: string; gstin: string; address: string; city: string | null; state: string; pincode: string | null; fssai: string | null; sac: string };
  lines: { name: string; quantity: number; price: number; amount: number }[];
}

export interface InvoiceFilters {
  /** An invoice number, an order number, or a buyer's name or GSTIN. */
  query?: string;
  status?: 'issued' | 'cancelled';
  /** ISO times: invoices issued at or after `from` and before `to`. */
  from?: string;
  to?: string;
  /** Page size, 1 to 200 (default 50). */
  limit?: number;
  before?: { issuedAt: string; id: string } | null;
}

export interface InvoicePage {
  invoices: Invoice[];
  hasMore: boolean;
  /** Over ALL invoices that match, not just this page; cancelled invoices are left out. */
  summary: { count: number; taxableValue: number; tax: number; total: number };
}

export interface AdminService {
  /** Tax invoices. Needs the restaurant's legal name, GSTIN, address and state in Settings (`business-details-missing` otherwise). */
  invoices: {
    search(restaurant: RestaurantInfo, filters: InvoiceFilters): Promise<InvoicePage>;
    /** Issues the invoice for a served order; asking again returns the same one. `buyer.gstin` of another state makes it IGST. */
    issue(restaurant: RestaurantInfo, orderId: string, buyer?: { name?: string; mobile?: string; gstin?: string }): Promise<Invoice>;
    /** The invoice already issued for this order, or `null`. */
    forOrder(restaurant: RestaurantInfo, orderId: string): Promise<Invoice | null>;
    cancel(restaurant: RestaurantInfo, invoiceId: string, reason: string): Promise<Invoice>;
  };

  /** Which screens this restaurant has, in order. A restaurant cannot change its own modules; a module with no entry is off. */
  modules: { list(restaurant: RestaurantInfo): Promise<ModuleConfig[]> };

  overview(restaurant: RestaurantInfo): Promise<AdminOverview>;

  menu: {
    list(restaurant: RestaurantInfo): Promise<MenuCategory[]>;
    /** Creates the category when `id` is empty, otherwise updates it. Returns the saved category. */
    saveCategory(restaurant: RestaurantInfo, category: Pick<MenuCategory, 'id' | 'name' | 'icon'> & { sortOrder?: number }): Promise<MenuCategory>;
    deleteCategory(restaurant: RestaurantInfo, categoryId: string): Promise<void>;
    /** Creates the item when `id` is empty, otherwise updates it. */
    saveItem(restaurant: RestaurantInfo, item: Omit<MenuItem, 'id'> & { id: string }): Promise<MenuItem>;
    deleteItem(restaurant: RestaurantInfo, itemId: string): Promise<void>;
    /** Sets the order of the categories to exactly `categoryIds`. */
    reorderCategories(restaurant: RestaurantInfo, categoryIds: string[]): Promise<void>;
    /** Sets the order of the dishes within one category to exactly `itemIds`. */
    reorderItems(restaurant: RestaurantInfo, categoryId: string, itemIds: string[]): Promise<void>;
    /** Changes the same fields on many dishes at once (switch off, mark popular, move to another category). */
    bulkUpdate(restaurant: RestaurantInfo, itemIds: string[], patch: MenuBulkPatch): Promise<void>;
    bulkDelete(restaurant: RestaurantInfo, itemIds: string[]): Promise<void>;
    /** Creates or updates dishes from spreadsheet rows (up to 500); bad rows are reported and never block good ones. */
    importRows(restaurant: RestaurantInfo, rows: MenuImportRow[]): Promise<MenuImportResult>;
  };

  /** Automatic translation of what the owner writes. Off (and harmless) until a translation engine key is set on the server. */
  translation: {
    /** Whether translation is switched on, and how many are waiting or could not be made. The demo restaurant is always off. */
    status(restaurant: RestaurantInfo): Promise<TranslationStatus>;
    /** Queues every missing language and every failed one ("Translate what is missing" / "Try again"), starts the worker, and returns the new status. */
    fillMissing(restaurant: RestaurantInfo): Promise<TranslationStatus>;
  };

  orders: {
    search(restaurant: RestaurantInfo, filters: OrderFilters): Promise<OrderPage>;
  };

  audit: {
    /** Newest first. `before` is the `at` of the last entry already shown. */
    list(restaurant: RestaurantInfo, options?: { limit?: number; before?: string | null }): Promise<AuditEntry[]>;
  };

  offers: {
    list(restaurant: RestaurantInfo): Promise<Offer[]>;
    /** Creates or replaces the offer with this code. `previousCode` is set when the code itself was edited. */
    save(restaurant: RestaurantInfo, offer: Offer, previousCode?: string): Promise<Offer[]>;
    delete(restaurant: RestaurantInfo, code: string): Promise<Offer[]>;
  };

  reviews: {
    /** Newest first. */
    list(restaurant: RestaurantInfo): Promise<AdminReview[]>;
    /** Adds a manual entry, or changes one (all fields), or changes a guest's row (the note only). */
    save(restaurant: RestaurantInfo, draft: ReviewDraft): Promise<AdminReview>;
    delete(restaurant: RestaurantInfo, id: string): Promise<void>;
  };

  tables: {
    list(restaurant: RestaurantInfo): Promise<AdminTable[]>;
    add(restaurant: RestaurantInfo): Promise<AdminTable[]>;
    delete(restaurant: RestaurantInfo, number: number): Promise<AdminTable[]>;
    setActive(restaurant: RestaurantInfo, number: number, isActive: boolean): Promise<AdminTable[]>;
    /** New secret for the table's QR link. Printed codes with the old one stop working once the server checks it (Phase 3). */
    rotate(restaurant: RestaurantInfo, number: number): Promise<AdminTable[]>;
    /** The name printed on the table's QR standee; an empty text puts the default back. Never changes the number or the link. */
    setLabel(restaurant: RestaurantInfo, number: number, label: string): Promise<AdminTable[]>;
  };

  staff: {
    list(restaurant: RestaurantInfo): Promise<StaffMember[]>;
    invite(restaurant: RestaurantInfo, input: { name: string; mobile: string; email?: string | null; role: StaffRole }): Promise<StaffInvite>;
    /** A new temporary password for an existing member (they forgot theirs; the old one stops working); `null` where there is no such thing. */
    resetPassword(restaurant: RestaurantInfo, id: string): Promise<StaffCredentials | null>;
    setRole(restaurant: RestaurantInfo, id: string, role: StaffRole): Promise<StaffMember[]>;
    setActive(restaurant: RestaurantInfo, id: string, isActive: boolean): Promise<StaffMember[]>;
  };

  settings: {
    get(restaurant: RestaurantInfo): Promise<RestaurantSettings>;
    save(restaurant: RestaurantInfo, settings: RestaurantSettings): Promise<RestaurantSettings>;
  };
}
