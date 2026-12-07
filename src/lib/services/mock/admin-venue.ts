// The demo restaurant's admin service for the overview, tables, team and settings, over the shared demo database (db.ts).
// Rules the UI explains in words (last owner, manager versus owner, deactivating yourself) are enforced here too, and
// break with a stable code in the error message so the screen can say what happened in the user's language.
import { isSeedHex, BRAND_SEED } from '@/design-system/theme/seed-presets';
import { parseMobile10, parseOptionalEmail, resolveLoginId } from '@/lib/credentials';
import type { AdminOverview, AdminService, AdminTable, DailyRevenue, Order, RestaurantSettings, StaffMember, StaffRole, StaffSession } from '../types';
import { readDb, updateDb } from './db';
import { orderNow } from './orders';

export const VENUE_ERRORS = {
  lastOwner: 'last-owner',
  managerOwner: 'manager-cannot-change-owner',
  deactivateSelf: 'cannot-deactivate-self',
  nameRequired: 'name-required',
  nameInvalid: 'name-invalid',
  mobileRequired: 'mobile-required',
  mobileInvalid: 'mobile-invalid',
  mobileDuplicate: 'mobile-duplicate',
  emailInvalid: 'email-invalid',
  emailDuplicate: 'email-duplicate',
  accountConflict: 'account-conflict',
  accountPending: 'account-pending',
  cannotDeleteParcel: 'cannot-delete-parcel',
  notFound: 'not-found',
  gstInvalid: 'gst-invalid',
  colourInvalid: 'colour-invalid',
  languagesInvalid: 'languages-invalid',
  currencyInvalid: 'currency-invalid',
  timezoneInvalid: 'timezone-invalid',
  // The live service reports these too (the database and the staff routes); the demo never raises them but the screens read both.
  forbidden: 'forbidden',
  unauthorized: 'unauthorized',
  imageTooLarge: 'image-too-large',
  imageType: 'image-type',
  unknown: 'unknown',
} as const;

export type VenueErrorCode = (typeof VENUE_ERRORS)[keyof typeof VENUE_ERRORS];

/**
 * The stable code carried by an error thrown from this service, or null for any other failure. A live error is a `ServiceError`
 * whose message is the code; one that arrives only as a Postgres or PostgREST code (a row-level-security refusal, an expired
 * token) is mapped to the nearest one so the screen can still say something useful.
 */
export function venueErrorCode(error: unknown): VenueErrorCode | null {
  const message = error instanceof Error ? error.message : '';
  if ((Object.values(VENUE_ERRORS) as string[]).includes(message)) return message as VenueErrorCode;
  const code = error && typeof error === 'object' && 'code' in error ? String((error as { code: unknown }).code ?? '') : '';
  if (code === '42501') return VENUE_ERRORS.forbidden;
  if (code === 'PGRST301' || code === '401' || /jwt/i.test(message)) return VENUE_ERRORS.unauthorized;
  return null;
}

export const CURRENCIES = ['INR', 'USD', 'EUR', 'AED'] as const;

/** True for a name the browser's time zone database knows ("Asia/Kolkata", "UTC"), the same test the database applies in its own terms. */
export function isTimeZone(name: unknown): name is string {
  if (typeof name !== 'string' || !name.trim()) return false;
  try {
    new Intl.DateTimeFormat(undefined, { timeZone: name });
    return true;
  } catch {
    return false;
  }
}

const ACTIVE_STATUSES: Order['status'][] = ['pending', 'accepted', 'preparing', 'ready'];
const RECENT_COUNT = 8;
const TOKEN_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

// ── Overview ───────────────────────────────────────────────────────────────────────────────────────────────────────

/** "YYYY-MM-DD" in the viewer's own time zone, so "today" means the day the restaurant is living through. */
function localDateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function daysBefore(now: Date, days: number): Date {
  const d = new Date(now);
  d.setDate(d.getDate() - days);
  return d;
}

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

function overview(): AdminOverview {
  const now = new Date();
  const orders = readDb().orders.map((stored) => orderNow(stored, now.getTime()));
  // A cancelled order was never a sale: it counts in neither the orders nor the revenue.
  const sold = orders.filter((o) => o.status !== 'cancelled');

  const byDay = new Map<string, DailyRevenue>();
  for (const order of sold) {
    const key = localDateKey(new Date(order.createdAt));
    const day = byDay.get(key) ?? { date: key, revenue: 0, orders: 0 };
    day.revenue = round2(day.revenue + order.totals.total);
    day.orders += 1;
    byDay.set(key, day);
  }

  const week: DailyRevenue[] = [];
  for (let back = 6; back >= 0; back--) {
    const key = localDateKey(daysBefore(now, back));
    week.push(byDay.get(key) ?? { date: key, revenue: 0, orders: 0 });
  }

  const summary = (day: DailyRevenue) => ({
    orders: day.orders,
    revenue: day.revenue,
    averageTicket: day.orders === 0 ? 0 : round2(day.revenue / day.orders),
  });

  return {
    today: { ...summary(week[6]), active: orders.filter((o) => ACTIVE_STATUSES.includes(o.status)).length },
    yesterday: summary(week[5]),
    week,
    recent: [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, RECENT_COUNT),
  };
}

// ── Tables ─────────────────────────────────────────────────────────────────────────────────────────────────────────

function newToken(): string {
  const bytes = new Uint8Array(8);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => TOKEN_ALPHABET[b % TOKEN_ALPHABET.length]).join('');
}

const sortedTables = (tables: AdminTable[]) => [...tables].sort((a, b) => a.number - b.number);

// ── Team ───────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Who is acting. In the demo that is the signed-in demo account, matched to the team by email/loginId. */
function actingSession(): StaffSession | null {
  try {
    const raw = window.localStorage.getItem('rm:v1:demo-session');
    return raw ? (JSON.parse(raw) as StaffSession) : null;
  } catch {
    return null;
  }
}

const sameId = (a: string | null | undefined, b: string | null | undefined) =>
  Boolean(a && b && a.trim().toLowerCase() === b.trim().toLowerCase());

function activeOwners(staff: StaffMember[]): number {
  return staff.filter((m) => m.role === 'owner' && m.isActive).length;
}

/** The rules every change to a team member must pass. `next` is the member as it would be afterwards. */
function checkTeamChange(staff: StaffMember[], member: StaffMember, next: Pick<StaffMember, 'role' | 'isActive'>): void {
  const actor = actingSession();
  // Only an owner may touch an owner, or make one.
  if (actor?.role === 'manager' && (member.role === 'owner' || next.role === 'owner') && (member.role !== next.role || member.isActive !== next.isActive)) {
    throw new Error(VENUE_ERRORS.managerOwner);
  }
  const isSelf = actor
    ? sameId(actor.loginId ?? actor.email, member.loginId) ||
      sameId(actor.email, member.email) ||
      (actor.mobile ? sameId(actor.mobile, member.mobile) : false)
    : false;
  if (isSelf && member.isActive && !next.isActive) throw new Error(VENUE_ERRORS.deactivateSelf);
  const losesOwner = member.role === 'owner' && member.isActive && (next.role !== 'owner' || !next.isActive);
  if (losesOwner && activeOwners(staff) <= 1) throw new Error(VENUE_ERRORS.lastOwner);
}

function changeMember(id: string, next: (member: StaffMember) => Pick<StaffMember, 'role' | 'isActive'>): StaffMember[] {
  const staff = readDb().staff;
  const member = staff.find((m) => m.id === id);
  if (!member) throw new Error(VENUE_ERRORS.notFound);
  checkTeamChange(staff, member, next(member));
  return updateDb((db) => {
    const target = db.staff.find((m) => m.id === id)!;
    Object.assign(target, next(target));
  }).staff;
}

// ── Settings ───────────────────────────────────────────────────────────────────────────────────────────────────────

function validateSettings(settings: RestaurantSettings): void {
  if (!settings.name.trim()) throw new Error(VENUE_ERRORS.nameRequired);
  if (!Number.isInteger(settings.taxRateBps) || settings.taxRateBps < 0 || settings.taxRateBps > 2800) throw new Error(VENUE_ERRORS.gstInvalid);
  if (settings.brandSeed !== null && !isSeedHex(settings.brandSeed)) throw new Error(VENUE_ERRORS.colourInvalid);
  if (!settings.enabledLocales.includes('en') || !settings.enabledLocales.includes(settings.defaultLocale)) throw new Error(VENUE_ERRORS.languagesInvalid);
  if (!(CURRENCIES as readonly string[]).includes(settings.currency)) throw new Error(VENUE_ERRORS.currencyInvalid);
  if (!isTimeZone(settings.timezone)) throw new Error(VENUE_ERRORS.timezoneInvalid);
  if (typeof settings.requireTableToken !== 'boolean') throw new Error(VENUE_ERRORS.unknown);
}

export const adminVenue: Pick<AdminService, 'overview' | 'tables' | 'staff' | 'settings'> = {
  overview: async () => overview(),

  tables: {
    async list() {
      return sortedTables(readDb().tables);
    },
    async add() {
      return sortedTables(
        updateDb((db) => {
          const next = db.tables.reduce((highest, t) => Math.max(highest, t.number), 0) + 1;
          db.tables.push({ number: next, isActive: true, qrToken: newToken(), qrRotatedAt: new Date().toISOString() });
        }).tables,
      );
    },
    async delete(_restaurant, number) {
      if (!Number.isInteger(number) || number <= 0) throw new Error(VENUE_ERRORS.cannotDeleteParcel);
      return sortedTables(
        updateDb((db) => {
          const index = db.tables.findIndex((t) => t.number === number);
          if (index === -1) throw new Error(VENUE_ERRORS.notFound);
          db.tables.splice(index, 1);
        }).tables,
      );
    },
    async setActive(_restaurant, number, isActive) {
      return sortedTables(
        updateDb((db) => {
          const table = db.tables.find((t) => t.number === number);
          if (!table) throw new Error(VENUE_ERRORS.notFound);
          table.isActive = isActive;
        }).tables,
      );
    },
    async setLabel(_restaurant, number, label) {
      const text = label.trim();
      if (text.length > 24) throw new Error('label-too-long');
      return sortedTables(
        updateDb((db) => {
          const table = db.tables.find((t) => t.number === number);
          if (!table) throw new Error(VENUE_ERRORS.notFound);
          table.label = text || null;
        }).tables,
      );
    },
    async rotate(_restaurant, number) {
      return sortedTables(
        updateDb((db) => {
          const table = db.tables.find((t) => t.number === number);
          if (!table) throw new Error(VENUE_ERRORS.notFound);
          let token = newToken();
          while (token === table.qrToken) token = newToken();
          table.qrToken = token;
          table.qrRotatedAt = new Date().toISOString();
        }).tables,
      );
    },
  },

  staff: {
    async list() {
      return readDb().staff;
    },
    async invite(_restaurant, input) {
      const name = input.name.trim();
      if (!name) throw new Error(VENUE_ERRORS.nameRequired);

      const rawMobile = typeof input.mobile === 'string' ? input.mobile.trim() : '';
      if (!rawMobile) throw new Error(VENUE_ERRORS.mobileRequired);
      const mobile10 = parseMobile10(rawMobile);
      if (!mobile10) throw new Error(VENUE_ERRORS.mobileInvalid);

      const emailParsed = parseOptionalEmail(input.email);
      if (!emailParsed.ok) throw new Error(VENUE_ERRORS.emailInvalid);
      const email = emailParsed.email;

      const staff = readDb().staff;
      if (staff.some((m) => m.mobile === mobile10)) throw new Error(VENUE_ERRORS.mobileDuplicate);
      if (email && staff.some((m) => sameId(m.email, email))) throw new Error(VENUE_ERRORS.emailDuplicate);
      if (input.role === 'owner' && actingSession()?.role === 'manager') throw new Error(VENUE_ERRORS.managerOwner);

      const members = updateDb((db) => {
        const highest = db.staff.reduce((max, m) => Math.max(max, Number(m.id.replace('staff-', '')) || 0), 0);
        db.staff.push({
          id: `staff-${highest + 1}`,
          name,
          email,
          mobile: mobile10,
          loginId: resolveLoginId(email, mobile10),
          role: input.role,
          isActive: true,
        });
      }).staff;
      // The demo has no real accounts, so there is no ID and password to hand over.
      return { members, credentials: null };
    },
    async resetPassword() {
      return null;
    },
    async setRole(_restaurant, id, role: StaffRole) {
      return changeMember(id, (member) => ({ role, isActive: member.isActive }));
    },
    async setActive(_restaurant, id, isActive) {
      return changeMember(id, (member) => ({ role: member.role, isActive }));
    },
  },

  settings: {
    async get() {
      return { ...readDb().settings };
    },
    async save(_restaurant, settings) {
      validateSettings(settings);
      // The address of the restaurant's guest link never changes from here, and the default colour is stored as "no colour".
      const brandSeed = settings.brandSeed && settings.brandSeed.toUpperCase() !== BRAND_SEED.toUpperCase() ? settings.brandSeed.toUpperCase() : null;
      return {
        ...updateDb((db) => {
          db.settings = { ...settings, name: settings.name.trim(), slug: db.settings.slug, brandSeed };
        }).settings,
      };
    },
  },
};
