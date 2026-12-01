'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { EntButton, EntTextField } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { formatMobile, isValidMobile, normaliseMobile, readEntry, readGuest, saveGuest, type GuestEntry } from '@/lib/guest-session';
import { guestDetailsRequired } from '@/lib/services';
import { GuestShell } from './GuestShell';
import { GuestTicket } from './GuestTicket';
import { PortalSplash } from './PortalSplash';

type Errors = { name?: string; mobile?: string };

/**
 * Step two of a guest's visit: who is ordering. The slip on the page fills in as they type, which is the point of the
 * screen. It is a required step only where the backend identifies guests by mobile number (see guestDetailsRequired).
 */
export function CustomerDetailsPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { t } = useLocale();
  const [entry, setEntry] = React.useState<GuestEntry | null>(null);
  const [name, setName] = React.useState('');
  const [mobile, setMobile] = React.useState('');
  const [errors, setErrors] = React.useState<Errors>({});
  const formRef = React.useRef<HTMLFormElement>(null);

  React.useEffect(() => {
    // Already left details this visit: nothing to ask again.
    if (guestDetailsRequired(slug) && readGuest()) {
      router.replace(`/r/${slug}/menu`);
      return;
    }
    const known = readEntry(slug);
    // Arrived here directly: the entry page works out the restaurant and table, then sends the guest back.
    if (!known) router.replace(`/r/${slug}`);
    // A Free-plan restaurant never asks who is ordering: there is no ordering.
    else if (known.restaurant.features?.ordering === false) router.replace(`/r/${slug}/menu`);
    else setEntry(known);
  }, [slug, router]);

  if (!entry) return <PortalSplash />;

  const { restaurant, table } = entry;
  const tableLabel = !table || table.isParcel ? t('ticket.parcel') : t('ticket.table', { n: table.number });
  const digits = normaliseMobile(mobile);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const next: Errors = {};
    if (!name.trim()) next.name = t('customer.nameRequired');
    if (!isValidMobile(mobile)) next.mobile = t('customer.mobileInvalid');
    setErrors(next);
    if (next.name || next.mobile) {
      formRef.current?.querySelector<HTMLInputElement>(next.name ? 'input[name="name"]' : 'input[name="mobile"]')?.focus();
      return;
    }
    saveGuest({ name: name.trim(), mobile: digits });
    router.replace(`/r/${slug}/menu`);
  };

  return (
    <GuestShell restaurant={restaurant}>
      <section className="grid w-full gap-x-12 gap-y-6 py-4 m3-expanded:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] m3-expanded:py-10">
        <div className="flex max-w-xl flex-col gap-3 m3-expanded:col-start-1 m3-expanded:row-start-1">
          <h1 className="text-m3-headline-large m3-medium:text-m3-display-small">{t('customer.title')}</h1>
          <p className="text-m3-body-large text-on-surface-variant">{t('customer.lead')}</p>
        </div>

        <div className="mx-auto w-full max-w-sm m3-expanded:col-start-2 m3-expanded:row-span-2 m3-expanded:row-start-1 m3-expanded:self-center">
          <div className="rounded-m3-xl bg-surface-container p-4 m3-medium:p-6">
            <GuestTicket tableLabel={tableLabel} restaurantName={restaurant.name} name={name} mobile={formatMobile(digits)} />
          </div>
        </div>

        <form
          ref={formRef}
          noValidate
          onSubmit={onSubmit}
          data-testid="customer-form"
          className="flex w-full max-w-md flex-col gap-5 m3-expanded:col-start-1 m3-expanded:row-start-2"
        >
          <EntTextField
            name="name"
            label={t('customer.name')}
            value={name}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setName(e.target.value)}
            leadingIcon="person"
            autoComplete="name"
            error={!!errors.name}
            errorText={errors.name}
          />
          <EntTextField
            name="mobile"
            type="tel"
            label={t('customer.mobile')}
            value={mobile}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setMobile(e.target.value)}
            leadingIcon="smartphone"
            autoComplete="tel-national"
            supportingText={t('customer.mobileHint')}
            error={!!errors.mobile}
            errorText={errors.mobile}
            slotProps={{ htmlInput: { inputMode: 'numeric' } }}
          />
          <EntButton
            type="submit"
            size="medium"
            fullWidth
            icon="restaurant_menu"
            data-testid="customer-submit"
            sx={{ height: 'auto', minHeight: (theme: any) => theme.spacing(14), whiteSpace: 'normal', textAlign: 'center' }}
          >
            {t('customer.submit')}
          </EntButton>
        </form>
      </section>
    </GuestShell>
  );
}
