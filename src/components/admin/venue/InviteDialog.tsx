'use client';

import * as React from 'react';
import { EntButton, EntDialog, EntTextField } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { cleanAlphanumericName, parseMobile10, parseOptionalEmail } from '@/lib/credentials';
import type { StaffRole } from '@/lib/services/types';
import { VENUE_ERRORS, venueErrorCode } from '@/lib/services/mock/admin-venue';
import { VenueSelect } from './VenueSelect';
import { staffErrorText } from './venueErrors';

const px44 = (theme: any) => theme.spacing(11);

type Field = 'name' | 'mobile' | 'email';

/** Name, mobile, optional email and role for a new team member. Mistakes are said next to the field they belong to. */
export function InviteDialog({
  open,
  roles,
  live,
  onClose,
  onInvite,
}: {
  open: boolean;
  /** The roles the person inviting may give. */
  roles: StaffRole[];
  /** A real restaurant (the invitation ends with credentials to hand over) rather than the demo (the person is simply added). */
  live: boolean;
  onClose: () => void;
  onInvite: (input: { name: string; mobile: string; email?: string | null; role: StaffRole }) => Promise<void>;
}) {
  const { t } = useLocale();
  const [name, setName] = React.useState('');
  const [mobile, setMobile] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [role, setRole] = React.useState<StaffRole>('waiter');
  const [errors, setErrors] = React.useState<Partial<Record<Field | 'form', string>>>({});
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setName('');
    setMobile('');
    setEmail('');
    setRole(roles.includes('waiter') ? 'waiter' : roles[0]);
    setErrors({});
    // Only when the dialog opens: the list of roles does not change while it is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    const trimmedName = name.trim();
    if (!trimmedName) next.name = t('adminVenue.staff.nameRequired');
    else if (!cleanAlphanumericName(trimmedName)) next.name = t('adminVenue.staff.nameInvalid');
    const mobile10 = parseMobile10(mobile);
    if (!mobile.trim()) next.mobile = t('adminVenue.staff.mobileRequired');
    else if (!mobile10) next.mobile = t('adminVenue.staff.mobileInvalid');
    const emailCheck = parseOptionalEmail(email);
    if (!emailCheck.ok) next.email = t('adminVenue.staff.emailInvalid');
    setErrors(next);
    if (next.name || next.mobile || next.email || !mobile10 || !emailCheck.ok) return;

    setBusy(true);
    try {
      await onInvite({ name: trimmedName, mobile: mobile10, email: emailCheck.email, role });
    } catch (error) {
      const code = venueErrorCode(error) ?? (error instanceof Error ? error.message : '');
      setErrors(
        code === VENUE_ERRORS.emailDuplicate
          ? { email: t('adminVenue.staff.emailDuplicate') }
          : code === VENUE_ERRORS.emailInvalid
            ? { email: t('adminVenue.staff.emailInvalid') }
            : code === 'mobile-duplicate'
              ? { mobile: t('adminVenue.staff.mobileDuplicate') }
              : code === 'mobile-invalid'
                ? { mobile: t('adminVenue.staff.mobileInvalid') }
                : code === 'mobile-required'
                  ? { mobile: t('adminVenue.staff.mobileRequired') }
                  : code === VENUE_ERRORS.nameRequired
                    ? { name: t('adminVenue.staff.nameRequired') }
                    : code === 'name-invalid'
                      ? { name: t('adminVenue.staff.nameInvalid') }
                      : { form: staffErrorText(t, error) },
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <EntDialog
      open={open}
      title={t('adminVenue.staff.inviteTitle')}
      onClose={onClose}
      actions={
        <>
          <EntButton variant="text" onClick={onClose} sx={{ minHeight: px44 }}>
            {t('adminVenue.shared.cancel')}
          </EntButton>
          <EntButton variant="text" type="submit" form="invite-form" loading={busy} sx={{ minHeight: px44 }} data-testid="invite-submit">
            {t('adminVenue.staff.inviteSubmit')}
          </EntButton>
        </>
      }
    >
      <form id="invite-form" noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-4 pt-2" data-testid="invite-form">
        <p className="m-0 text-m3-body-medium">{t(live ? 'adminVenue.staff.inviteBodyLive' : 'adminVenue.staff.inviteBody')}</p>
        <EntTextField label={t('adminVenue.staff.inviteName')} value={name} onChange={(e) => setName(e.target.value)} error={!!errors.name} errorText={errors.name} required autoComplete="off" data-testid="invite-name" />
        <EntTextField
          label={t('adminVenue.staff.inviteMobile')}
          type="tel"
          inputMode="tel"
          value={mobile}
          onChange={(e) => setMobile(e.target.value)}
          error={!!errors.mobile}
          errorText={errors.mobile}
          required
          autoComplete="off"
          data-testid="invite-mobile"
        />
        <EntTextField
          label={t('adminVenue.staff.inviteEmailOptional')}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={!!errors.email}
          errorText={errors.email}
          autoComplete="off"
          data-testid="invite-email"
        />
        <VenueSelect label={t('adminVenue.staff.inviteRole')} value={role} onChange={(v) => setRole(v as StaffRole)} options={roles.map((r) => ({ value: r, label: t(`adminVenue.staff.roles.${r}`) }))} testId="invite-role" />
        {errors.form ? (
          <p role="alert" className="m-0 text-m3-body-medium text-error">
            {errors.form}
          </p>
        ) : null}
      </form>
    </EntDialog>
  );
}
