'use client';

import * as React from 'react';
import { EntButton, EntIcon, EntSwitch, useWindowSizeClass } from '@/design-system/ent';
import { useLocale, type MessageKey } from '@/i18n';
import { resolveLoginId } from '@/lib/credentials';
import type { StaffMember, StaffRole } from '@/lib/services/types';
import { CredentialsDialog, ResetPasswordDialog, useSignInAddress, type Handover } from '@/components/ui/CredentialsCard';
import { AdminPage } from './AdminPage';
import { InviteDialog } from './venue/InviteDialog';
import { PageState } from './venue/PageState';
import { VenueSelect } from './venue/VenueSelect';
import { VenueToast } from './venue/VenueToast';
import { useResource, useVenue } from './venue/useVenue';
import { staffErrorText } from './venue/venueErrors';

const px44 = (theme: any) => theme.spacing(11);
const ROLES: StaffRole[] = ['owner', 'manager', 'kitchen', 'waiter'];
const sameIdentifier = (a: string | null | undefined, b: string | null | undefined) => (a ?? '').trim().toLowerCase() === (b ?? '').trim().toLowerCase();

/** The sentence for a password reset that did not happen: the reset's own rules first, then the team's general ones. */
function resetErrorText(t: (key: MessageKey) => string, error: unknown): string {
  switch (error instanceof Error ? error.message : '') {
    case 'shared-account':
      return t('credentials.errors.sharedAccount');
    case 'not-found':
      return t('credentials.errors.notFound');
    case 'manager-cannot-change-owner':
      return t('credentials.reset.ownerOnly');
    default:
      return staffErrorText(t, error);
  }
}

type Note = 'adminVenue.staff.lockedOwner' | 'adminVenue.staff.lastOwner' | 'adminVenue.staff.selfDeactivate';

/** What the signed-in person may do to one member, and the sentence that says why when they may not. */
function rulesFor(member: StaffMember, team: StaffMember[], viewer: { userId: string; email: string; loginId?: string; role: StaffRole | null; isDemo: boolean }) {
  const isSelf = member.userId ? member.userId === viewer.userId : sameIdentifier(member.loginId ?? member.email, viewer.loginId ?? viewer.email);
  const lockedOwner = viewer.role === 'manager' && member.role === 'owner';
  const lastOwner = member.role === 'owner' && member.isActive && team.filter((m) => m.role === 'owner' && m.isActive).length === 1;
  const note: Note | null = lockedOwner ? 'adminVenue.staff.lockedOwner' : lastOwner ? 'adminVenue.staff.lastOwner' : isSelf && member.isActive ? 'adminVenue.staff.selfDeactivate' : null;
  return {
    isSelf,
    note,
    roleLocked: lockedOwner || lastOwner,
    activeLocked: lockedOwner || lastOwner || (isSelf && member.isActive),
    // A new password signs the holder in as that person, so it is for someone else, who can still sign in, and for an owner only from an
    // owner (the server holds the same line). The demo has no accounts to sign in to.
    canReset: !viewer.isDemo && !isSelf && member.isActive && (member.role !== 'owner' || viewer.role === 'owner'),
  };
}

/** The team: who can sign in, in which role, and whether they still can. Rules that stop a change are written next to the person. */
export function StaffAdminPage() {
  const { t } = useLocale();
  const { session, restaurant, admin } = useVenue();
  const { data, failed, reload, set } = useResource<StaffMember[]>(() => admin.staff.list(restaurant));
  const compact = useWindowSizeClass() === 'compact';
  const [inviting, setInviting] = React.useState(false);
  const [toast, setToast] = React.useState<string | null>(null);
  const [problem, setProblem] = React.useState<string | null>(null);
  const signInUrl = useSignInAddress('/admin/login');
  // The ID and password being handed over (held in this component's state only). It stays set while the dialog fades out, so the words
  // do not blank before it is gone.
  const [handover, setHandover] = React.useState<Handover | null>(null);
  const [handing, setHanding] = React.useState(false);
  const [resetting, setResetting] = React.useState<StaffMember | null>(null);
  const [resetBusy, setResetBusy] = React.useState(false);
  const closeToast = React.useCallback(() => setToast(null), []);

  if (!data) {
    return (
      <AdminPage>
        <PageState failed={failed} onRetry={reload} />
      </AdminPage>
    );
  }

  const viewer = { userId: session.userId, email: session.email, loginId: session.loginId, role: session.role, isDemo: session.isDemo };
  const grantable = ROLES.filter((r) => r !== 'owner' || session.role !== 'manager');

  const apply = async (change: Promise<StaffMember[]>, message: string) => {
    setProblem(null);
    try {
      set(await change);
      setToast(message);
    } catch (error) {
      setProblem(staffErrorText(t, error));
    }
  };

  const hand = (next: Handover) => {
    setHandover(next);
    setHanding(true);
  };

  const changeRole = (member: StaffMember, role: StaffRole) =>
    apply(admin.staff.setRole(restaurant, member.id, role), t('adminVenue.staff.roleToast', { name: member.name, role: t(`adminVenue.staff.roles.${role}`) }));
  const changeActive = (member: StaffMember, isActive: boolean) =>
    apply(admin.staff.setActive(restaurant, member.id, isActive), t(isActive ? 'adminVenue.staff.activatedToast' : 'adminVenue.staff.deactivatedToast', { name: member.name }));

  const invite = async (input: { name: string; mobile: string; email?: string | null; role: StaffRole }) => {
    const result = await admin.staff.invite(restaurant, input);
    set(result.members);
    setInviting(false);
    setProblem(null);
    // A real restaurant cannot email yet, so the person who invited hands the ID and password over (or, for someone who already had an
    // account, is told there is nothing to hand over); the demo just adds them.
    const loginId = result.credentials?.loginId ?? resolveLoginId(input.email ?? null, input.mobile);
    if (result.credentials || result.existingAccount) hand({ kind: 'invite', name: input.name, email: loginId, credentials: result.credentials });
    else setToast(t('adminVenue.staff.invitedToast', { name: input.name }));
  };

  const resetPassword = async () => {
    if (!resetting || resetBusy) return;
    const member = resetting;
    setProblem(null);
    setResetBusy(true);
    try {
      const credentials = await admin.staff.resetPassword(restaurant, member.id);
      if (credentials) hand({ kind: 'reset', name: member.name, email: credentials.loginId || member.loginId || member.email || member.mobile || '', credentials });
      else setProblem(t('adminVenue.shared.saveFailed'));
    } catch (error) {
      setProblem(resetErrorText(t, error));
    } finally {
      setResetBusy(false);
      setResetting(null);
    }
  };

  const roleOptions = (member: StaffMember) => (grantable.includes(member.role) ? grantable : [member.role, ...grantable]).map((r) => ({ value: r, label: t(`adminVenue.staff.roles.${r}`) }));

  const identity = (member: StaffMember, rules: ReturnType<typeof rulesFor>, noteId: string) => (
    <div className="flex min-w-0 flex-col gap-1">
      <p className="m-0 flex flex-wrap items-center gap-2 text-m3-title-medium">
        {member.name}
        {rules.isSelf ? <span className="rounded-m3-sm bg-secondary-container px-2 py-0.5 text-m3-label-medium text-on-secondary-container">{t('adminVenue.staff.you')}</span> : null}
      </p>
      {member.email ? <p className="m-0 break-all text-m3-body-medium text-on-surface-variant">{member.email}</p> : null}
      {member.mobile ? <p className="m-0 break-all text-m3-body-medium text-on-surface-variant">{member.mobile}</p> : null}
      {!member.email && !member.mobile ? <p className="m-0 break-all text-m3-body-medium text-on-surface-variant">{member.loginId}</p> : null}
      {rules.note ? (
        <p id={noteId} data-testid="staff-note" className="m-0 mt-1 flex items-start gap-2 text-m3-body-small text-on-surface-variant">
          <EntIcon name="info" size={18} className="mt-0.5 shrink-0" />
          {t(rules.note)}
        </p>
      ) : null}
      {rules.canReset ? (
        <div className="mt-1">
          <EntButton
            variant="text"
            icon="lock_reset"
            onClick={() => setResetting(member)}
            aria-label={t('credentials.reset.actionFor', { name: member.name })}
            sx={{ minHeight: px44 }}
            data-testid="staff-reset"
          >
            {t('credentials.reset.action')}
          </EntButton>
        </div>
      ) : null}
    </div>
  );

  return (
    <AdminPage
      description={t('adminVenue.staff.description')}
      actions={
        <EntButton icon="person_add" onClick={() => setInviting(true)} sx={{ minHeight: px44 }} data-testid="invite">
          {t('adminVenue.staff.invite')}
        </EntButton>
      }
    >
      {problem ? (
        <div role="alert" data-testid="staff-error" className="flex items-start justify-between gap-3 rounded-m3-lg bg-error-container p-4 text-on-error-container">
          <p className="m-0 flex items-start gap-2 text-m3-body-medium">
            <EntIcon name="error" size={20} className="mt-0.5 shrink-0" />
            {problem}
          </p>
        </div>
      ) : null}

      {compact ? (
        <ul aria-label={t('adminVenue.staff.listLabel')} className="m-0 flex list-none flex-col gap-3 p-0">
          {data.map((member) => {
            const rules = rulesFor(member, data, viewer);
            const noteId = `staff-note-${member.id}`;
            return (
              <li key={member.id} data-testid={`staff-${member.id}`} className="flex flex-col gap-3 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4">
                {identity(member, rules, noteId)}
                <VenueSelect
                  label={t('adminVenue.staff.role')}
                  value={member.role}
                  options={roleOptions(member)}
                  disabled={rules.roleLocked}
                  describedBy={rules.note ? noteId : undefined}
                  onChange={(r) => void changeRole(member, r as StaffRole)}
                  testId="staff-role"
                />
                <EntSwitch label={t('adminVenue.staff.active')} checked={member.isActive} disabled={rules.activeLocked} onChange={(e) => void changeActive(member, e.target.checked)} />
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="overflow-hidden rounded-m3-lg border border-outline-variant bg-surface-container-low">
          <table className="w-full border-collapse text-start" data-testid="staff-table">
            <caption className="sr-only">{t('adminVenue.staff.listLabel')}</caption>
            <thead>
              <tr className="border-b border-outline-variant text-m3-label-large text-on-surface-variant">
                <th scope="col" className="px-4 py-3 text-start font-medium">{t('adminVenue.staff.name')}</th>
                <th scope="col" className="w-56 px-4 py-3 text-start font-medium">{t('adminVenue.staff.role')}</th>
                <th scope="col" className="w-44 px-4 py-3 text-start font-medium">{t('adminVenue.staff.active')}</th>
              </tr>
            </thead>
            <tbody>
              {data.map((member) => {
                const rules = rulesFor(member, data, viewer);
                const noteId = `staff-note-${member.id}`;
                return (
                  <tr key={member.id} data-testid={`staff-${member.id}`} className="border-b border-outline-variant align-top last:border-b-0">
                    <td className="px-4 py-3">{identity(member, rules, noteId)}</td>
                    <td className="px-4 py-3">
                      <VenueSelect
                        label={t('adminVenue.staff.roleFor', { name: member.name })}
                        hideLabel
                        value={member.role}
                        options={roleOptions(member)}
                        disabled={rules.roleLocked}
                        describedBy={rules.note ? noteId : undefined}
                        onChange={(r) => void changeRole(member, r as StaffRole)}
                        testId="staff-role"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <EntSwitch label={t('adminVenue.staff.active')} checked={member.isActive} disabled={rules.activeLocked} onChange={(e) => void changeActive(member, e.target.checked)} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <InviteDialog open={inviting} roles={grantable} live={!session.isDemo} onClose={() => setInviting(false)} onInvite={invite} />
      <CredentialsDialog open={handing} handover={handover} businessName={restaurant.name} signInUrl={signInUrl} onClose={() => setHanding(false)} />
      <ResetPasswordDialog open={resetting !== null} name={resetting?.name ?? ''} busy={resetBusy} onConfirm={() => void resetPassword()} onClose={() => setResetting(null)} />
      <VenueToast message={toast} onClose={closeToast} />
    </AdminPage>
  );
}
