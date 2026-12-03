'use client';

import * as React from 'react';
import Link from 'next/link';
import { EntButton, EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { cleanAlphanumericName, parseMobile10, parseOptionalEmail, resolveLoginId } from '@/lib/credentials';
import { platformErrorCode, platformErrorText } from '@/lib/platform/errors';
import { PartialCustomerError, platform } from '@/lib/platform/service';
import { cleanSlugInput, slugProblem, suggestSlug, type SlugProblem } from '@/lib/platform/slug';
import { guestPath } from '@/lib/platform/theme';
import { PLANS, STARTING_STATUSES, type CustomerStatus, type NewCustomerResult, type PartialCustomer, type Plan } from '@/lib/platform/types';
import { AdminPage } from '@/components/admin/AdminPage';
import { AppSelect } from '@/components/ui/AppSelect';
import { Field, SourceSelect, useSourceLabel } from './fields';
import { GuestLinkCard, OwnerLogin } from './ShareBlocks';
import { BTN, ErrorNote, LinkButton, Panel, PlanChip, SlugPath, StatusChip, px44, useSiteOrigin } from './ui';

const STEPS = ['business', 'owner', 'package', 'review'] as const;
type Step = (typeof STEPS)[number];

interface Draft {
  name: string;
  slug: string;
  /** True once the person has typed their own link name; until then it follows the business name. */
  slugTouched: boolean;
  city: string;
  ownerName: string;
  ownerEmail: string;
  phone: string;
  source: string;
  notes: string;
  plan: Plan;
  status: CustomerStatus;
}

const EMPTY: Draft = { name: '', slug: '', slugTouched: false, city: '', ownerName: '', ownerEmail: '', phone: '', source: '', notes: '', plan: 'free', status: 'active' };

type Errors = Partial<Record<'name' | 'slug' | 'ownerName' | 'ownerEmail' | 'phone', string>>;
/** The field each mistake belongs to, so the first one can take the keyboard. */
const FIELD_ID: Record<keyof Errors, string> = { name: 'name', slug: 'slug', ownerName: 'owner-name', ownerEmail: 'owner-email', phone: 'phone' };

const FREE_ITEMS = ['menu', 'offers', 'tables', 'settings', 'activity'] as const;
const PRO_ITEMS = ['everythingFree', 'orders', 'kitchen', 'invoices', 'staff', 'dashboard'] as const;

type Outcome = { kind: 'done'; made: NewCustomerResult } | { kind: 'partial'; made: PartialCustomer };

function Stepper({ step, onGo }: { step: Step; onGo: (step: Step) => void }) {
  const { t, number } = useLocale();
  const current = STEPS.indexOf(step);
  return (
    <nav aria-label={t('platform.new.stepsLabel')} data-testid="new-stepper">
      <ol className="m-0 flex list-none items-center gap-2 p-0">
        {STEPS.map((key, index) => {
          const done = index < current;
          const here = index === current;
          const marker = (
            <>
              <span
                aria-hidden="true"
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-m3-full text-m3-label-large tabular-nums ${
                  here ? 'bg-primary text-on-primary' : done ? 'bg-primary-container text-on-primary-container' : 'border border-outline text-on-surface-variant'
                }`}
              >
                {done ? <EntIcon name="check" size={18} /> : number(index + 1)}
              </span>
              <span className={`${here ? '' : 'hidden m3-medium:inline'} text-m3-label-large ${here ? 'text-on-surface' : 'text-on-surface-variant'}`}>{t(`platform.new.steps.${key}`)}</span>
            </>
          );
          return (
            <React.Fragment key={key}>
              {index > 0 ? <li aria-hidden="true" className={`h-px min-w-3 flex-1 ${index <= current ? 'bg-primary' : 'bg-outline-variant'}`} /> : null}
              <li aria-current={here ? 'step' : undefined} data-testid={`step-${key}`} className="flex shrink-0 items-center">
                {done ? (
                  <button
                    type="button"
                    onClick={() => onGo(key)}
                    className="md-state-layer flex min-h-11 items-center gap-2 rounded-m3-full pe-3 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary"
                    aria-label={t('platform.new.backToStep', { step: t(`platform.new.steps.${key}`) })}
                  >
                    {marker}
                  </button>
                ) : (
                  <span className="flex min-h-11 items-center gap-2">{marker}</span>
                )}
              </li>
            </React.Fragment>
          );
        })}
      </ol>
    </nav>
  );
}

/** One of the two packages as a large selectable card: what it includes, and what guests can do. Selection is the radio mark and a border, never colour alone. */
function PackageCard({ plan, selected, onSelect }: { plan: Plan; selected: boolean; onSelect: () => void }) {
  const { t } = useLocale();
  const items = plan === 'free' ? FREE_ITEMS : PRO_ITEMS;
  return (
    <label
      data-testid={`package-${plan}`}
      className={`relative flex min-w-0 cursor-pointer flex-col gap-4 rounded-m3-lg border-2 p-5 has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-secondary ${
        selected ? 'border-primary bg-secondary-container text-on-secondary-container' : 'border-outline-variant bg-surface-container-low text-on-surface hover:bg-surface-container'
      }`}
    >
      <input type="radio" name="plan" value={plan} checked={selected} onChange={onSelect} className="peer sr-only" data-testid={`package-${plan}-input`} />
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-m3-md bg-surface text-on-surface">
            <EntIcon name={plan === 'free' ? 'qr_code_2' : 'workspace_premium'} size={24} />
          </span>
          <span className="text-m3-title-large">{t(`platform.packages.${plan}.title`)}</span>
        </div>
        <EntIcon name={selected ? 'radio_button_checked' : 'radio_button_unchecked'} size={24} fill={selected ? 1 : 0} className="shrink-0" />
      </div>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2 text-m3-body-large">
            <EntIcon name="check" size={20} className="mt-0.5 shrink-0" />
            {t(`platform.packages.items.${item}`)}
          </li>
        ))}
      </ul>
      <p className={`m-0 mt-auto border-t pt-3 text-m3-body-medium ${selected ? 'border-on-secondary-container/30' : 'border-outline-variant text-on-surface-variant'}`}>{t(`platform.packages.${plan}.guests`)}</p>
    </label>
  );
}

function ReviewGroup({ title, onEdit, children, id }: { title: string; onEdit: () => void; children: React.ReactNode; id: string }) {
  const { t } = useLocale();
  return (
    <section aria-labelledby={`review-${id}`} className="flex flex-col gap-2 rounded-m3-md border border-outline-variant p-4" data-testid={`review-${id}`}>
      <div className="flex items-center justify-between gap-3">
        <h3 id={`review-${id}`} className="m-0 text-m3-title-small">
          {title}
        </h3>
        <EntButton variant="text" icon="edit" onClick={onEdit} aria-label={`${t('platform.new.edit')}: ${title}`} sx={{ minHeight: px44 }}>
          {t('platform.new.edit')}
        </EntButton>
      </div>
      <dl className="m-0 grid grid-cols-1 gap-x-4 gap-y-2 m3-medium:grid-cols-[10rem_minmax(0,1fr)]">{children}</dl>
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-m3-body-medium text-on-surface-variant">{label}</dt>
      <dd className="m-0 min-w-0 break-words text-m3-body-large">{children}</dd>
    </>
  );
}

/** What is shown once the customer exists: the guest link with its QR code, and the owner's ID and temporary password to hand over. */
function Created({ outcome, draft, onAnother }: { outcome: Outcome; draft: Draft; onAnother: () => void }) {
  const { t } = useLocale();
  const { made } = outcome;
  return (
    <AdminPage>
      <div className="flex flex-col gap-2" data-testid="created">
        <span aria-hidden="true" className={`flex h-12 w-12 items-center justify-center rounded-m3-md ${outcome.kind === 'done' ? 'bg-primary-container text-on-primary-container' : 'bg-error-container text-on-error-container'}`}>
          <EntIcon name={outcome.kind === 'done' ? 'check_circle' : 'warning'} size={24} />
        </span>
        <h2 className="m-0 text-m3-headline-small">{outcome.kind === 'done' ? t('platform.done.title') : t('platform.done.partialTitle')}</h2>
        <p className="m-0 flex flex-wrap items-center gap-2 text-m3-body-large text-on-surface-variant">
          <span className="text-on-surface">{draft.name}</span>
          <PlanChip plan={draft.plan} />
          <SlugPath slug={made.slug} />
        </p>
      </div>

      {outcome.kind === 'partial' ? <ErrorNote data-testid="created-partial">{t('credentials.created.partialBody', { name: draft.name })}</ErrorNote> : null}

      <div className="grid grid-cols-1 gap-4 m3-expanded:grid-cols-2 m3-expanded:items-start">
        <Panel title={t('platform.done.guestTitle')} note={draft.plan === 'free' ? t('platform.done.guestNoteFree') : t('platform.done.guestNotePro')}>
          <GuestLinkCard url={made.guestUrl} slug={made.slug} />
        </Panel>
        {outcome.kind === 'done' ? (
          <Panel title={t('credentials.created.ownerTitle')} note={t('credentials.created.ownerNote', { name: draft.ownerName })} data-testid="created-owner">
            <OwnerLogin
              credentials={outcome.made.credentials}
              ownerName={draft.ownerName}
              ownerLoginId={outcome.made.credentials?.loginId ?? resolveLoginId(draft.ownerEmail.trim() || null, parseMobile10(draft.phone) ?? draft.phone.trim())}
              restaurantName={draft.name}
            />
          </Panel>
        ) : (
          <Panel title={t('platform.done.ownerMissingTitle')} note={t('platform.done.ownerMissingNote')} data-testid="created-owner-missing">
            <LinkButton component={Link} href={`/platform/customers/${made.id}?section=team`} icon="key" sx={BTN} data-testid="finish-owner">
              {t('credentials.customerTeam.create')}
            </LinkButton>
          </Panel>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <LinkButton component={Link} href={`/platform/customers/${made.id}`} icon="storefront" sx={BTN} data-testid="open-customer">
          {t('platform.done.open')}
        </LinkButton>
        <EntButton variant="tonal" icon="person_add" onClick={onAnother} sx={BTN} data-testid="add-another">
          {t('platform.done.another')}
        </EntButton>
      </div>
    </AdminPage>
  );
}

/**
 * Adding a customer, as a short stepper rather than one long form: the business, its owner, the package, and a last look. Creating
 * makes the restaurant and the owner's account (an ID and a temporary password) in one go (the server route), then hands over the guest link.
 */
export function NewCustomerPage() {
  const { t } = useLocale();
  const origin = useSiteOrigin();
  const sourceLabel = useSourceLabel();
  const [step, setStep] = React.useState<Step>('business');
  const [draft, setDraft] = React.useState<Draft>(EMPTY);
  const [attempted, setAttempted] = React.useState<Partial<Record<Step, boolean>>>({});
  const [serverErrors, setServerErrors] = React.useState<Errors>({});
  const [failure, setFailure] = React.useState<string | null>(null);
  const [creating, setCreating] = React.useState(false);
  const [outcome, setOutcome] = React.useState<Outcome | null>(null);
  const headingRef = React.useRef<HTMLHeadingElement>(null);
  const mounted = React.useRef(false);

  // Moving to another step puts the keyboard and screen readers on its heading, since the old step's controls are gone.
  React.useEffect(() => {
    if (mounted.current) headingRef.current?.focus();
    mounted.current = true;
  }, [step]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setServerErrors({});
    setFailure(null);
  };
  const setName = (name: string) =>
    setDraft((d) => ({ ...d, name, slug: d.slugTouched ? d.slug : suggestSlug(name) }));
  const setSlug = (raw: string) => {
    const slug = cleanSlugInput(raw);
    setDraft((d) => ({ ...d, slug, slugTouched: slug !== '' }));
    setServerErrors({});
  };

  const slugText = (problem: SlugProblem | null): string | undefined => {
    switch (problem) {
      case 'empty':
        return t('platform.new.slugEmpty');
      case 'format':
        return t('platform.new.slugFormat');
      case 'short':
        return t('platform.new.slugShort');
      case 'long':
        return t('platform.new.slugLong');
      case 'reserved':
        return t('platform.new.slugReserved');
      default:
        return undefined;
    }
  };

  const errors = (which: Step): Errors => {
    const found: Errors = {};
    if (which === 'business') {
      if (!draft.name.trim()) found.name = t('platform.new.nameRequired');
      const problem = slugProblem(draft.slug);
      if (problem) found.slug = slugText(problem);
    }
    if (which === 'owner') {
      if (!draft.ownerName.trim()) found.ownerName = t('platform.new.ownerNameRequired');
      else if (!cleanAlphanumericName(draft.ownerName)) found.ownerName = t('platform.errors.nameInvalid');
      if (!draft.phone.trim()) found.phone = t('platform.errors.mobileRequired');
      else if (!parseMobile10(draft.phone)) found.phone = t('platform.errors.mobileInvalid');
      const emailCheck = parseOptionalEmail(draft.ownerEmail);
      if (!emailCheck.ok) found.ownerEmail = t('signIn.emailInvalid');
    }
    return found;
  };

  // A step's mistakes show once the person has tried to move on from it; the link name also tells them as they type.
  const shown = (which: Step): Errors => {
    const own = errors(which);
    const live: Errors = which === 'business' && draft.slug ? { slug: own.slug } : {};
    return { ...(attempted[which] ? own : live), ...serverErrors };
  };

  const go = (target: Step) => {
    setFailure(null);
    setStep(target);
  };

  const next = (event: React.FormEvent) => {
    event.preventDefault();
    if (step === 'review') return void create();
    const own = errors(step);
    if (Object.keys(own).length > 0) {
      setAttempted((a) => ({ ...a, [step]: true }));
      const first = FIELD_ID[Object.keys(own)[0] as keyof Errors];
      document.querySelector<HTMLInputElement>(`[data-testid="${first}"]`)?.focus();
      return;
    }
    go(STEPS[STEPS.indexOf(step) + 1]);
  };

  const create = async () => {
    if (creating) return;
    setCreating(true);
    setFailure(null);
    setServerErrors({});
    try {
      const mobile10 = parseMobile10(draft.phone) ?? draft.phone.trim();
      const emailCheck = parseOptionalEmail(draft.ownerEmail);
      const contactEmail = emailCheck.ok ? emailCheck.email : draft.ownerEmail.trim().toLowerCase() || null;
      const made = await platform.createCustomer({
        name: draft.name.trim(),
        slug: draft.slug,
        plan: draft.plan,
        contact: {
          contactName: draft.ownerName.trim(),
          contactEmail,
          contactPhone: mobile10,
          city: draft.city.trim(),
          source: draft.source,
          notes: draft.notes,
          status: draft.status,
        },
        owner: { name: draft.ownerName.trim(), mobile: mobile10, email: contactEmail },
      });
      setOutcome({ kind: 'done', made });
    } catch (error) {
      const code = platformErrorCode(error);
      if (error instanceof PartialCustomerError && error.partial) {
        setOutcome({ kind: 'partial', made: error.partial });
      } else if (code === 'slug-taken' || code === 'slug-invalid') {
        setServerErrors({ slug: platformErrorText(t, error) });
        setStep('business');
      } else if (code === 'name-required') {
        setServerErrors({ name: platformErrorText(t, error) });
        setStep('business');
      } else if (code === 'mobile-required' || code === 'mobile-invalid' || code === 'mobile-duplicate' || code === 'mobile-company-staff') {
        setServerErrors({ phone: platformErrorText(t, error) });
        setStep('owner');
      } else if (code === 'email-invalid' || code === 'email-company-staff') {
        setServerErrors({ ownerEmail: platformErrorText(t, error) });
        setStep('owner');
      } else if (code === 'owner-name-required' || code === 'name-invalid') {
        setServerErrors({ ownerName: platformErrorText(t, error) });
        setStep('owner');
      } else if (code === 'account-conflict') {
        setFailure(platformErrorText(t, error));
        setStep('owner');
      } else {
        setFailure(platformErrorText(t, error));
      }
    } finally {
      setCreating(false);
    }
  };

  const reset = () => {
    setDraft(EMPTY);
    setAttempted({});
    setServerErrors({});
    setFailure(null);
    setOutcome(null);
    setStep('business');
    mounted.current = false;
  };

  if (outcome) return <Created outcome={outcome} draft={draft} onAnother={reset} />;

  const visible = shown(step);
  const linkPreview = `${origin}${guestPath(draft.slug || t('platform.new.slugExample'))}`;
  const none = t('platform.new.notGiven');

  return (
    <AdminPage description={t('platform.new.description')}>
      <div className="flex w-full max-w-3xl flex-col gap-6">
        <Stepper step={step} onGo={go} />

        <form noValidate onSubmit={next} aria-labelledby="new-step-title" className="flex flex-col gap-6" data-testid="new-customer-form">
          <section className="flex flex-col gap-6 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4 m3-medium:p-6">
            <div className="flex flex-col gap-1">
              <h2 id="new-step-title" ref={headingRef} tabIndex={-1} className="m-0 text-m3-title-large outline-none" data-testid="new-step-title">
                {t(`platform.new.${step}.title`)}
              </h2>
              <p className="m-0 text-m3-body-large text-on-surface-variant">{t(`platform.new.${step}.lead`)}</p>
            </div>

            {step === 'business' ? (
              <div className="flex flex-col gap-5">
                <Field id="name" label={t('platform.new.name')} value={draft.name} onChange={setName} error={visible.name} max={80} required autoComplete="organization" />
                <div className="flex flex-col gap-3">
                  <Field id="slug" label={t('platform.new.slug')} value={draft.slug} onChange={setSlug} hint={t('platform.new.slugHint')} error={visible.slug} max={40} required autoComplete="off" />
                  <div className="flex flex-col gap-1 rounded-m3-md bg-surface-container px-4 py-3" data-testid="guest-link-preview">
                    <span className="text-m3-label-medium text-on-surface-variant">{t('platform.new.guestLinkPreview')}</span>
                    <span className="break-all font-mono text-m3-body-medium">{linkPreview}</span>
                  </div>
                </div>
                <Field id="city" label={t('platform.new.city')} value={draft.city} onChange={(v) => set('city', v)} max={60} icon="location_on" autoComplete="address-level2" />
              </div>
            ) : null}

            {step === 'owner' ? (
              <div className="flex flex-col gap-5">
                <div className="grid gap-5 m3-medium:grid-cols-2">
                  <Field id="owner-name" label={t('platform.new.ownerName')} value={draft.ownerName} onChange={(v) => set('ownerName', v)} error={visible.ownerName} max={80} required autoComplete="off" />
                  <Field id="phone" label={t('platform.new.phone')} value={draft.phone} onChange={(v) => set('phone', v)} error={visible.phone} type="tel" inputMode="tel" max={40} required icon="call" autoComplete="off" />
                </div>
                <div className="grid gap-5 m3-medium:grid-cols-2">
                  <Field id="owner-email" label={t('platform.new.ownerEmail')} value={draft.ownerEmail} onChange={(v) => set('ownerEmail', v)} error={visible.ownerEmail} type="email" max={200} icon="mail" autoComplete="off" />
                  <SourceSelect value={draft.source} onChange={(v) => set('source', v)} />
                </div>
                <Field id="notes" label={t('platform.new.notes')} value={draft.notes} onChange={(v) => set('notes', v)} hint={t('platform.new.notesHint')} multiline rows={3} max={1000} counter={1000} />
              </div>
            ) : null}

            {step === 'package' ? (
              <div className="flex flex-col gap-5">
                <fieldset className="m-0 min-w-0 border-0 p-0" data-testid="package-group">
                  <legend className="sr-only">{t('platform.new.packageLegend')}</legend>
                  <div className="grid gap-4 m3-medium:grid-cols-2">
                    {PLANS.map((plan) => (
                      <PackageCard key={plan} plan={plan} selected={draft.plan === plan} onSelect={() => set('plan', plan)} />
                    ))}
                  </div>
                </fieldset>
                <div className="max-w-sm">
                  <AppSelect
                    label={t('platform.new.status')}
                    value={draft.status}
                    onChange={(v) => set('status', v as CustomerStatus)}
                    options={STARTING_STATUSES.map((s) => ({ value: s, label: t(`platform.status.${s}`) }))}
                    helperText={t('platform.new.statusHint')}
                    data-testid="field-status"
                  />
                </div>
              </div>
            ) : null}

            {step === 'review' ? (
              <div className="flex flex-col gap-4" data-testid="review">
                <ReviewGroup id="business" title={t('platform.new.steps.business')} onEdit={() => go('business')}>
                  <Row label={t('platform.new.name')}>{draft.name}</Row>
                  <Row label={t('platform.new.guestLinkPreview')}>
                    <span className="break-all font-mono text-m3-body-medium">{linkPreview}</span>
                  </Row>
                  <Row label={t('platform.new.city')}>{draft.city.trim() || none}</Row>
                </ReviewGroup>
                <ReviewGroup id="owner" title={t('platform.new.steps.owner')} onEdit={() => go('owner')}>
                  <Row label={t('platform.new.ownerName')}>{draft.ownerName}</Row>
                  <Row label={t('platform.new.phone')}>{parseMobile10(draft.phone) ?? (draft.phone.trim() || none)}</Row>
                  <Row label={t('platform.new.ownerEmail')}>{draft.ownerEmail.trim() || none}</Row>
                  <Row label={t('platform.fields.source')}>{sourceLabel(draft.source) || none}</Row>
                  <Row label={t('platform.new.notes')}>{draft.notes.trim() || none}</Row>
                </ReviewGroup>
                <ReviewGroup id="package" title={t('platform.new.steps.package')} onEdit={() => go('package')}>
                  <Row label={t('platform.new.packageLegend')}>
                    <span className="inline-flex flex-wrap items-center gap-2">
                      <PlanChip plan={draft.plan} />
                      <span className="text-m3-body-medium text-on-surface-variant">{t(`platform.packages.${draft.plan}.guests`)}</span>
                    </span>
                  </Row>
                  <Row label={t('platform.new.status')}>
                    <StatusChip status={draft.status} />
                  </Row>
                </ReviewGroup>
                <p className="m-0 flex items-start gap-2 text-m3-body-medium text-on-surface-variant">
                  <EntIcon name="info" size={20} className="mt-0.5 shrink-0" />
                  {t('credentials.created.reviewNote')}
                </p>
              </div>
            ) : null}

            {failure ? <ErrorNote data-testid="new-error">{failure}</ErrorNote> : null}
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {step === 'business' ? (
              <LinkButton component={Link} href="/platform/customers" variant="text" sx={BTN} data-testid="new-cancel">
                {t('platform.new.cancel')}
              </LinkButton>
            ) : (
              <EntButton variant="text" icon="arrow_back" onClick={() => go(STEPS[STEPS.indexOf(step) - 1])} sx={BTN} data-testid="new-back">
                {t('platform.new.back')}
              </EntButton>
            )}
            <EntButton
              type="submit"
              icon={step === 'review' ? 'person_add' : undefined}
              trailingIcon={step === 'review' ? undefined : 'arrow_forward'}
              loading={creating}
              sx={BTN}
              data-testid={step === 'review' ? 'new-create' : 'new-next'}
            >
              {step === 'review' ? (creating ? t('platform.new.creating') : t('platform.new.create')) : t('platform.new.next')}
            </EntButton>
          </div>
        </form>
      </div>
    </AdminPage>
  );
}
