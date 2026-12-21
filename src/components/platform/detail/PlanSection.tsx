'use client';

import * as React from 'react';
import { EntButton, EntDialog, EntIcon, EntIconButton, EntSwitch } from '@/design-system/ent';
import { LOCALES, LOCALE_META, useLocale, type Locale, type LocalizedText } from '@/i18n';
import { adminShellMessages } from '@/i18n/messages/modules/adminShell';
import { platformErrorText } from '@/lib/platform/errors';
import { differsFromPlan } from '@/lib/platform/plans';
import { platform } from '@/lib/platform/service';
import { PLANS, type CustomerDetail, type CustomerModule, type Plan } from '@/lib/platform/types';
import { MODULE_CATALOG } from '@/components/admin/shell/modules';
import { Field } from '../fields';
import { usePlatform } from '../PlatformProvider';
import { BTN, ErrorNote, Panel, PlanChip, px44 } from '../ui';

const FREE_ITEMS = ['menu', 'offers', 'reviews', 'tables', 'settings', 'activity'] as const;
const PRO_ITEMS = ['everythingFree', 'orders', 'kitchen', 'invoices', 'staff', 'dashboard'] as const;
const NAME_MAX = 40;

/** The standard name of a module in a given language, for the hint under each box. */
const standardNameIn = (code: Locale, key: CustomerModule['key']): string => adminShellMessages[code].nav[key];

/** A module's name in this person's language: the custom name when the customer has one, else the standard name. */
function useModuleName() {
  const { t, locale } = useLocale();
  return {
    standard: (key: CustomerModule['key']) => t(`adminShell.nav.${key}`),
    shown: (module: CustomerModule) => module.label[locale]?.trim() || t(`adminShell.nav.${module.key}`),
  };
}

/** The dialog that switches a customer between Free and Pro, in plain words about what each switch does. */
function ChangePlanDialog({ open, customer, onClose, onChange }: { open: boolean; customer: CustomerDetail; onClose: () => void; onChange: (next: CustomerDetail) => void }) {
  const { t } = useLocale();
  const { notify } = usePlatform();
  const other: Plan = customer.plan === 'pro' ? 'free' : 'pro';
  const [target, setTarget] = React.useState<Plan>(other);
  const [busy, setBusy] = React.useState(false);
  const [problem, setProblem] = React.useState<string | null>(null);

  // Each time it opens it starts on the other plan, with nothing said yet.
  React.useEffect(() => {
    if (!open) return;
    setTarget(other);
    setProblem(null);
  }, [open, other]);

  const same = target === customer.plan;
  const switchPlan = async () => {
    if (same || busy) return;
    setBusy(true);
    setProblem(null);
    try {
      onChange(await platform.setPlan(customer.id, target));
      notify(t('platform.plan.changedToast', { name: customer.name, plan: t(`platform.plan.${target}`) }));
      onClose();
    } catch (error) {
      setProblem(platformErrorText(t, error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <EntDialog
      open={open}
      title={t('platform.plan.changeTitle', { name: customer.name })}
      onClose={onClose}
      actions={
        <>
          <EntButton variant="text" onClick={onClose} sx={{ minHeight: px44 }} data-testid="plan-cancel">
            {t('platform.common.cancel')}
          </EntButton>
          <EntButton onClick={() => void switchPlan()} disabled={same} loading={busy} sx={{ minHeight: px44 }} data-testid="plan-confirm">
            {t(`platform.plan.switchTo.${target}`)}
          </EntButton>
        </>
      }
      data-testid="plan-dialog"
    >
      <div className="flex flex-col gap-4 pt-2">
        <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
          <legend className="sr-only">{t('platform.plan.changeLegend')}</legend>
          {PLANS.map((plan) => (
            <label
              key={plan}
              className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-m3-md border px-4 has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-secondary ${
                target === plan ? 'border-primary bg-secondary-container text-on-secondary-container' : 'border-outline-variant text-on-surface'
              }`}
            >
              <input type="radio" name="target-plan" value={plan} checked={target === plan} onChange={() => setTarget(plan)} className="sr-only" data-testid={`plan-option-${plan}`} />
              <EntIcon name={target === plan ? 'radio_button_checked' : 'radio_button_unchecked'} size={24} fill={target === plan ? 1 : 0} className="shrink-0" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-m3-title-small">{t(`platform.packages.${plan}.title`)}</span>
                {plan === customer.plan ? <span className="text-m3-body-small">{t('platform.plan.current')}</span> : null}
              </span>
            </label>
          ))}
        </fieldset>

        <div className="flex flex-col gap-2 text-m3-body-medium" data-testid="plan-consequence" aria-live="polite">
          <p className="m-0">{same ? t('platform.plan.sameBody', { plan: t(`platform.plan.${target}`) }) : t(`platform.plan.consequence.${target}`)}</p>
          {same ? null : <p className="m-0 text-on-surface-variant">{t('platform.plan.consequence.kept')}</p>}
        </div>

        {problem ? <ErrorNote>{problem}</ErrorNote> : null}
      </div>
    </EntDialog>
  );
}

/** Renames one module for this customer, per language. Leaving every box empty puts the standard name back. */
function RenameDialog({ module, onClose, onSave }: { module: CustomerModule | null; onClose: () => void; onSave: (label: LocalizedText) => Promise<void> }) {
  const { t } = useLocale();
  const names = useModuleName();
  const [draft, setDraft] = React.useState<Record<Locale, string>>({ en: '', hi: '', gu: '' });
  const [busy, setBusy] = React.useState(false);
  const [problem, setProblem] = React.useState<string | null>(null);
  // The module being renamed outlives the dialog's close fade, so the words do not blank before it is gone.
  const kept = React.useRef<CustomerModule | null>(null);
  if (module) kept.current = module;
  const shown = module ?? kept.current;

  React.useEffect(() => {
    if (!module) return;
    setDraft({ en: module.label.en ?? '', hi: module.label.hi ?? '', gu: module.label.gu ?? '' });
    setProblem(null);
  }, [module]);

  if (!shown) return null;

  const save = async () => {
    setBusy(true);
    setProblem(null);
    const label: LocalizedText = {};
    for (const code of LOCALES) if (draft[code].trim()) label[code] = draft[code].trim();
    try {
      await onSave(label);
    } catch (error) {
      setProblem(platformErrorText(t, error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <EntDialog
      open={module !== null}
      title={t('platform.modules.renameTitle', { name: names.standard(shown.key) })}
      onClose={onClose}
      actions={
        <>
          <EntButton variant="text" onClick={onClose} sx={{ minHeight: px44 }}>
            {t('platform.common.cancel')}
          </EntButton>
          <EntButton onClick={() => void save()} loading={busy} sx={{ minHeight: px44 }} data-testid="rename-save">
            {t('platform.common.save')}
          </EntButton>
        </>
      }
      data-testid="rename-dialog"
    >
      <div className="flex flex-col gap-4 pt-2">
        <p className="m-0">{t('platform.modules.renameLead')}</p>
        {LOCALES.map((code) => (
          <div key={code} lang={code}>
            <Field id={`rename-${code}`} label={LOCALE_META[code].autonym} value={draft[code]} onChange={(v) => setDraft((d) => ({ ...d, [code]: v }))} max={NAME_MAX} hint={t('platform.modules.renameHint', { name: standardNameIn(code, shown.key) })} />
          </div>
        ))}
        {problem ? <ErrorNote>{problem}</ErrorNote> : null}
      </div>
    </EntDialog>
  );
}

/** The customer's plan and the screens they have: change the plan, switch one screen on or off, rename it, or put them all back to the plan. */
export function PlanSection({ customer, onChange }: { customer: CustomerDetail; onChange: (next: CustomerDetail) => void }) {
  const { t, date } = useLocale();
  const { notify } = usePlatform();
  const names = useModuleName();
  const [changing, setChanging] = React.useState(false);
  const [resetting, setResetting] = React.useState(false);
  const [renaming, setRenaming] = React.useState<CustomerModule | null>(null);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [problem, setProblem] = React.useState<string | null>(null);

  const run = async (token: string, action: () => Promise<CustomerDetail>, message: string) => {
    setBusy(token);
    setProblem(null);
    try {
      onChange(await action());
      notify(message);
      return true;
    } catch (error) {
      setProblem(platformErrorText(t, error));
      return false;
    } finally {
      setBusy(null);
    }
  };

  const toggle = (module: CustomerModule, enabled: boolean) =>
    run(module.key, () => platform.setModule(customer.id, module.key, enabled), t(enabled ? 'platform.modules.onToast' : 'platform.modules.offToast', { module: names.shown(module), name: customer.name }));

  const reset = async () => {
    const ok = await run('reset', () => platform.setPlan(customer.id, customer.plan), t('platform.modules.resetToast', { name: customer.name, plan: t(`platform.plan.${customer.plan}`) }));
    if (ok) setResetting(false);
  };

  const items = customer.plan === 'free' ? FREE_ITEMS : PRO_ITEMS;

  return (
    <>
      {problem ? <ErrorNote data-testid="plan-error">{problem}</ErrorNote> : null}

      <Panel
        title={t('platform.plan.title')}
        data-testid="plan-panel"
        actions={
          <EntButton variant="tonal" icon="swap_horiz" onClick={() => setChanging(true)} sx={BTN} data-testid="change-plan">
            {t('platform.plan.change')}
          </EntButton>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <PlanChip plan={customer.plan} />
            <span className="text-m3-body-medium text-on-surface-variant">
              {customer.planChangedAt ? t('platform.plan.since', { date: date(customer.planChangedAt) }) : t('platform.plan.sinceStart')}
            </span>
          </div>
          <p className="m-0 text-m3-title-small">{t(`platform.packages.${customer.plan}.title`)}</p>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {items.map((item) => (
              <li key={item} className="flex items-start gap-2 text-m3-body-large">
                <EntIcon name="check" size={20} className="mt-0.5 shrink-0 text-on-surface-variant" />
                {t(`platform.packages.items.${item}`)}
              </li>
            ))}
          </ul>
          <p className="m-0 text-m3-body-medium text-on-surface-variant">{t(`platform.packages.${customer.plan}.guests`)}</p>
        </div>
      </Panel>

      <Panel
        title={t('platform.modules.title')}
        note={t('platform.modules.note')}
        data-testid="modules-panel"
        actions={
          <EntButton variant="outlined" icon="restart_alt" onClick={() => setResetting(true)} sx={BTN} data-testid="reset-modules">
            {t('platform.modules.reset')}
          </EntButton>
        }
      >
        <ul className="m-0 flex list-none flex-col p-0">
          {customer.modules.map((module, index) => {
            const custom = module.label;
            const hasCustom = Object.values(custom).some((v) => v?.trim());
            const differs = differsFromPlan(customer.plan, module.key, module.isEnabled);
            const note = differs ? (module.isEnabled ? t('platform.modules.addedByHand') : t('platform.modules.offByHand')) : null;
            return (
              <li key={module.key} data-testid={`module-${module.key}`} className={`flex flex-col gap-1 py-3 ${index === 0 ? '' : 'border-t border-outline-variant'}`}>
                <div className="flex items-center gap-3">
                  <EntIcon name={MODULE_CATALOG[module.key].icon} size={24} className="shrink-0 text-on-surface-variant" />
                  <div className="min-w-0 flex-1">
                    <EntSwitch
                      label={names.shown(module)}
                      supportingText={t(`platform.modules.about.${module.key}`)}
                      checked={module.isEnabled}
                      disabled={busy !== null}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => void toggle(module, e.target.checked)}
                      data-testid={`module-switch-${module.key}`}
                    />
                  </div>
                  <EntIconButton
                    icon="edit"
                    label={t('platform.modules.renameLabel', { name: names.shown(module) })}
                    onClick={() => setRenaming(module)}
                    sx={{ width: px44, height: px44 }}
                    data-testid={`module-rename-${module.key}`}
                  />
                </div>
                {hasCustom || note ? (
                  <p className="m-0 ps-9 text-m3-body-small text-on-surface-variant">
                    {hasCustom ? t('platform.modules.standardName', { name: names.standard(module.key) }) : null}
                    {hasCustom && note ? ' · ' : null}
                    {note}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
        {customer.plan === 'free' ? <p className="m-0 mt-2 text-m3-body-small text-on-surface-variant">{t('platform.modules.freeNote')}</p> : null}
      </Panel>

      <ChangePlanDialog open={changing} customer={customer} onClose={() => setChanging(false)} onChange={onChange} />

      <EntDialog
        open={resetting}
        title={t('platform.modules.resetTitle', { plan: t(`platform.plan.${customer.plan}`) })}
        onClose={() => setResetting(false)}
        actions={
          <>
            <EntButton variant="text" onClick={() => setResetting(false)} sx={{ minHeight: px44 }}>
              {t('platform.common.cancel')}
            </EntButton>
            <EntButton onClick={() => void reset()} loading={busy === 'reset'} sx={{ minHeight: px44 }} data-testid="reset-confirm">
              {t('platform.modules.resetConfirm')}
            </EntButton>
          </>
        }
        data-testid="reset-dialog"
      >
        {t('platform.modules.resetBody', { name: customer.name, plan: t(`platform.plan.${customer.plan}`) })}
      </EntDialog>

      <RenameDialog
        module={renaming}
        onClose={() => setRenaming(null)}
        onSave={async (label) => {
          const target = renaming;
          if (!target) return;
          const updated = await platform.setModule(customer.id, target.key, target.isEnabled, label);
          onChange(updated);
          notify(t('platform.modules.renamedToast', { module: names.standard(target.key) }));
          setRenaming(null);
        }}
      />
    </>
  );
}
