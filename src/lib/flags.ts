// Feature flags of the speed program (docs/perf/PROGRESS.md). Every behaviour change of the program ships with its flag OFF here; once the
// change is tested and measured, switching it on is a one-line commit that edits the default below (that is the audit trail, and a revert
// is one more line). For local runs and tests a flag can be forced without editing this file:
//   build-time flags (the `NEXT_PUBLIC_` ones are inlined by `next build`):  NEXT_PUBLIC_RM_GUEST_THUMBS=1 NEXT_PUBLIC_RM_STAFF_BOOT_CACHE=1 NEXT_PUBLIC_RM_KDS_INCREMENTAL=1
//   server flag, read on every request:                                      RM_GUEST_SSR=on | off | slugs:raju,patel-fastfood
// Nothing in this file may import from the app: it is read by server and client code alike.

const on = (value: string | undefined): boolean => value === '1' || value === 'on' || value === 'true';
/** A flag with a code default: the environment can still force it either way ('0'/'off' turns it off, '1'/'on' turns it on). */
const flag = (value: string | undefined, fallback: boolean): boolean => (value === undefined || value === '' ? fallback : on(value));

export const FLAGS = {
  /** G3: guest photos are served from the 480 px thumbnail (srcset keeps the 900 px original for dense screens; falls back to the original). */
  GUEST_THUMBS: flag(process.env.NEXT_PUBLIC_RM_GUEST_THUMBS, true),
  /** S4: staff screens boot from one query and a stale-while-revalidate copy of the restaurant and its modules. */
  STAFF_BOOT_CACHE: on(process.env.NEXT_PUBLIC_RM_STAFF_BOOT_CACHE) || false,
  /** K2: the kitchen applies realtime changes to its board instead of re-running the whole snapshot. */
  KDS_INCREMENTAL: on(process.env.NEXT_PUBLIC_RM_KDS_INCREMENTAL) || false,
  /** X1: when true every i18n namespace is registered eagerly (the pre-split behaviour); the escape hatch for the dictionary split. */
  EAGER_I18N: on(process.env.NEXT_PUBLIC_RM_EAGER_I18N) || false,
} as const;

/** G5: the server-rendered guest menu. 'off' | 'on' | 'slugs:<comma separated slugs>'. Server only; read per request (env first, then this default). */
const DEFAULT_GUEST_SSR = 'on';

export function guestSsrEnabled(slug: string): boolean {
  const value = (process.env.RM_GUEST_SSR ?? DEFAULT_GUEST_SSR).trim().toLowerCase();
  if (on(value)) return true;
  if (value.startsWith('slugs:')) return value.slice('slugs:'.length).split(',').map((s) => s.trim()).filter(Boolean).includes(slug.toLowerCase());
  return false;
}
