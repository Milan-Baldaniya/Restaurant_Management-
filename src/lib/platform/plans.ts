// What each package contains. The database's app.apply_plan is the authority (it sets the modules and the server refuses orders on
// Free); this mirrors it so the portal can say, in plain words, what a plan switch does and spot a module that differs from its plan.
import type { ModuleKey } from '@/lib/services/types';
import type { Plan } from './types';

/** Every module, in the standard order. */
export const ALL_MODULES: readonly ModuleKey[] = ['overview', 'orders', 'invoices', 'menu', 'offers', 'reviews', 'tables', 'staff', 'activity', 'settings', 'kitchen'];

const FREE_MODULES: readonly ModuleKey[] = ['menu', 'offers', 'reviews', 'tables', 'activity', 'settings'];

/** The modules a plan switches on. */
export function planModules(plan: Plan): readonly ModuleKey[] {
  return plan === 'pro' ? ALL_MODULES : FREE_MODULES;
}

/** True when a module's on/off state is not what its plan gives (it was changed by hand). */
export function differsFromPlan(plan: Plan, key: ModuleKey, isEnabled: boolean): boolean {
  return planModules(plan).includes(key) !== isEnabled;
}
