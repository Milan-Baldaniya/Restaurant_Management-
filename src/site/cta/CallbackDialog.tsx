'use client';

import * as React from 'react';
import { LEAD_LIMITS, validateLead, whatsappPrefill, type LeadClean, type LeadField } from '@/lib/leads';
import { parsePhone, whatsappHref } from '@/lib/site';
import { WhatsappMark } from './WhatsappMark';
import { useHaptics } from '@/lib/useHaptics';
import { CTA_COPY as copy } from './copy';
import { sendLead, type LeadToken } from './leadsClient';
import styles from './cta.module.css';

// The call-back form, in a native <dialog> opened with showModal(): the browser traps focus, closes it on Escape and makes the page behind it
// inert. It is a card in the middle of the screen, and a sheet from the bottom on a phone (cta.module.css). One per page: <CtaProvider> owns it.
// Fields, in this order: Naam, Restaurant ka naam, Shehar, Mobile number, then the unticked consent box, the notice and the button.
//   - on send the fields are checked with validateLead (the same function the server runs); the first one that fails shows its message under
//     it, takes focus, and is also spoken by the one role="alert" region (visually hidden for a field, visible for a failed send);
//   - states: idle, sending (button disabled, "Bhej rahe hain..."), success (the form is replaced by the approved line, focus moves to it),
//     error (the message for the server's code; when a WhatsApp number exists, the same message goes there instead, prefilled);
//   - the honeypot `enquiry_ref` (a name no autofill or password manager fills in) is an input a person never sees: off-screen, no tab stop, hidden from screen readers.
// Nothing here logs, and no value leaves the browser except in the request body of sendLead().

type Status = 'idle' | 'sending' | 'success' | 'error';
interface Values {
  name: string;
  restaurant: string;
  city: string;
  mobile: string;
  consent: boolean;
}
interface Announcement {
  text: string;
  visible: boolean;
}

const NO_VALUES: Values = { name: '', restaurant: '', city: '', mobile: '', consent: false };
const NO_ANNOUNCEMENT: Announcement = { text: '', visible: false };
/** Answers that say the form token is no good (too young, too old, not ours): the next try asks for a new one. */
const TOKEN_CODES = new Set(['too-fast', 'expired', 'invalid']);
/** A screen reader repeats a live region only when its text changes: a failed check on the same field empties it first, then fills it. */
const REANNOUNCE_MS = 80;
/** A click outside the card does not close the dialog in the first moments after it opened (a double tap on the button). */
const OPEN_GRACE_MS = 400;

const TEXT_FIELDS = [
  { field: 'name', input: { type: 'text', autoComplete: 'name', autoCapitalize: 'words', enterKeyHint: 'next', maxLength: LEAD_LIMITS.name, spellCheck: false } },
  { field: 'restaurant', input: { type: 'text', autoComplete: 'organization', autoCapitalize: 'words', enterKeyHint: 'next', maxLength: LEAD_LIMITS.restaurant } },
  { field: 'city', input: { type: 'text', autoComplete: 'address-level2', autoCapitalize: 'words', enterKeyHint: 'next', maxLength: LEAD_LIMITS.city } },
  { field: 'mobile', input: { type: 'tel', inputMode: 'tel', autoComplete: 'tel-national', enterKeyHint: 'next', maxLength: 20, spellCheck: false } },
] as const satisfies readonly { field: Exclude<LeadField, 'consent'>; input: React.InputHTMLAttributes<HTMLInputElement> }[];

/**
 * The ten digits of an Indian mobile written any usual way (+91 98765 43210, 098765 43210: a phone's autofill gives the last one); anything
 * else is handed on as typed and fails the check. The check itself is validateLead's.
 */
function tenDigits(raw: string): string {
  const phone = parsePhone(raw);
  return phone ? phone.slice(3) : raw;
}

const plain = (...names: string[]) => [...names, styles.plain].join(' ');

interface TextFieldProps {
  id: string;
  name: string;
  label: string;
  value: string;
  error: string | null;
  testId: string;
  inputRef: React.RefObject<HTMLInputElement>;
  onChange: (value: string) => void;
  input: React.InputHTMLAttributes<HTMLInputElement>;
}

/** A label that is always there (never a placeholder in its place), the input, and its message when the check failed. */
function TextField({ id, name, label, value, error, testId, inputRef, onChange, input }: TextFieldProps) {
  const errorId = `${id}-error`;
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <input
        {...input}
        ref={inputRef}
        id={id}
        name={name}
        className={styles.input}
        value={value}
        required
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
        data-testid={testId}
        onChange={(event) => onChange(event.target.value)}
      />
      {error ? (
        <p id={errorId} className={styles.error} data-testid={`${testId}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

export interface CallbackDialogProps {
  open: boolean;
  /** The dialog closed (by any way: the button, Escape, a click outside). */
  onClose: () => void;
  /** A lead was saved. */
  onSent: () => void;
  /** The form token. `true` asks for a new one. */
  getToken: (fresh?: boolean) => Promise<LeadToken | null>;
  /** See CtaProviderProps.whatsappNumber. */
  whatsappNumber?: string | null;
}

export function CallbackDialog({ open, onClose, onSent, getToken, whatsappNumber }: CallbackDialogProps) {
  const uid = React.useId();
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const nameRef = React.useRef<HTMLInputElement>(null);
  const restaurantRef = React.useRef<HTMLInputElement>(null);
  const cityRef = React.useRef<HTMLInputElement>(null);
  const mobileRef = React.useRef<HTMLInputElement>(null);
  const consentRef = React.useRef<HTMLInputElement>(null);
  const trapRef = React.useRef<HTMLInputElement>(null);
  const submitRef = React.useRef<HTMLButtonElement>(null);
  const successRef = React.useRef<HTMLParagraphElement>(null);
  const sendingRef = React.useRef(false);
  const freshTokenRef = React.useRef(false);
  const pressedOnBackdrop = React.useRef(false);
  const openedAt = React.useRef(0);
  const announceTimer = React.useRef(0);

  const [values, setValues] = React.useState<Values>(NO_VALUES);
  const [status, setStatus] = React.useState<Status>('idle');
  const [fieldError, setFieldError] = React.useState<LeadField | null>(null);
  const [announcement, setAnnouncement] = React.useState<Announcement>(NO_ANNOUNCEMENT);
  const { fire } = useHaptics();

  const sending = status === 'sending';
  const id = (part: string) => `${uid}-${part}`;
  const fieldRefs: Record<LeadField, React.RefObject<HTMLInputElement>> = { name: nameRef, restaurant: restaurantRef, city: cityRef, mobile: mobileRef, consent: consentRef };

  // The dialog follows `open`. Opening it again after a failed send starts clean (what was typed stays) and puts the cursor in the first field.
  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      openedAt.current = performance.now();
      setStatus((current) => (current === 'error' ? 'idle' : current));
      setFieldError(null);
      setAnnouncement(NO_ANNOUNCEMENT);
      nameRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // After a send: the success line takes focus (a screen reader reads it), and after a failure the button is the place to try again from.
  React.useEffect(() => {
    if (status === 'success') successRef.current?.focus();
    else if (status === 'error') submitRef.current?.focus();
  }, [status]);

  React.useEffect(() => () => window.clearTimeout(announceTimer.current), []);

  const close = () => dialogRef.current?.close();

  const announceField = (field: LeadField) => {
    window.clearTimeout(announceTimer.current);
    setAnnouncement(NO_ANNOUNCEMENT);
    announceTimer.current = window.setTimeout(() => setAnnouncement({ text: copy.errors[field], visible: false }), REANNOUNCE_MS);
  };

  const edit = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    // A message about a field goes away as soon as the person starts putting it right.
    if (fieldError === key) {
      window.clearTimeout(announceTimer.current);
      setFieldError(null);
      setAnnouncement(NO_ANNOUNCEMENT);
    }
  };

  const attempt = async (lead: LeadClean, trap: string): Promise<string | null> => {
    const issued = await getToken(freshTokenRef.current);
    freshTokenRef.current = false;
    if (!issued) return 'network';
    const result = await sendLead({ ...lead, consent: true, enquiry_ref: trap }, issued.token, issued.issuedAt);
    return result.ok ? null : result.code;
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sendingRef.current) return;
    const check = validateLead({ ...values, mobile: tenDigits(values.mobile) });
    if (!check.ok) {
      setFieldError(check.field);
      announceField(check.field);
      fieldRefs[check.field].current?.focus();
      return;
    }
    window.clearTimeout(announceTimer.current);
    setFieldError(null);
    setAnnouncement(NO_ANNOUNCEMENT);
    sendingRef.current = true;
    setStatus('sending');
    let code: string | null;
    try {
      code = await attempt(check.lead, trapRef.current?.value ?? '');
    } catch {
      code = 'unknown';
    }
    sendingRef.current = false;
    if (code === null) {
      onSent();
      setStatus('success');
      fire('success');
      return;
    }
    if (TOKEN_CODES.has(code)) freshTokenRef.current = true;
    setAnnouncement({ text: code === 'too-many' ? copy.tooMany : copy.sendFailed, visible: true });
    setStatus('error');
    fire('error');
  };

  // A click on the dim area is a click on the <dialog> itself. It only counts when the press began there too, so that selecting text in a field
  // and letting go outside the card does not close the form, and not in the first moments after it opened, so that the second tap of a double
  // tap on the button does not shut it again.
  const onPointerDown = (event: React.PointerEvent<HTMLDialogElement>) => {
    pressedOnBackdrop.current = event.target === event.currentTarget;
  };
  const onClick = (event: React.MouseEvent<HTMLDialogElement>) => {
    const outside = event.target === event.currentTarget && pressedOnBackdrop.current;
    pressedOnBackdrop.current = false;
    if (outside && performance.now() - openedAt.current > OPEN_GRACE_MS) close();
  };

  const fallbackHref = status === 'error' ? whatsappHref(whatsappPrefill(values.restaurant, values.city), whatsappNumber) : null;
  const consentError = fieldError === 'consent' ? copy.errors.consent : null;

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={id('title')}
      data-testid="callback-dialog"
      data-lenis-prevent
      onClose={onClose}
      onPointerDown={onPointerDown}
      onClick={onClick}
    >
      <div className={styles.panel}>
        <div className={styles.head}>
          <h2 id={id('title')} className={styles.title}>
            {copy.callback}
          </h2>
          {status === 'success' ? null : (
            <button type="button" className={plain(styles.close)} aria-label={copy.close} data-testid="lead-close" onClick={close}>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </div>

        {status === 'success' ? (
          <div className={styles.done}>
            <p ref={successRef} tabIndex={-1} className={styles.success} data-testid="lead-success">
              {copy.success}
            </p>
            <button type="button" className={plain(styles.btn, styles.secondary)} data-testid="lead-close" onClick={close}>
              {copy.close}
            </button>
          </div>
        ) : (
          <form className={styles.form} noValidate aria-busy={sending ? true : undefined} onSubmit={submit}>
            {TEXT_FIELDS.map(({ field, input }) => (
              <TextField
                key={field}
                id={id(field)}
                name={field}
                label={copy.fields[field]}
                value={values[field]}
                error={fieldError === field ? copy.errors[field] : null}
                testId={`lead-${field}`}
                inputRef={fieldRefs[field]}
                onChange={(value) => edit(field, value)}
                input={input}
              />
            ))}

            <div className={styles.field}>
              <div className={styles.consent}>
                <span className={styles.checkWrap}>
                  <input
                    ref={consentRef}
                    id={id('consent')}
                    name="consent"
                    type="checkbox"
                    className={styles.checkInput}
                    checked={values.consent}
                    required
                    aria-invalid={consentError ? 'true' : undefined}
                    aria-describedby={consentError ? `${id('notice')} ${id('consent-error')}` : id('notice')}
                    data-testid="lead-consent"
                    onChange={(event) => edit('consent', event.target.checked)}
                  />
                  <span className={styles.checkBox} aria-hidden="true" />
                </span>
                <label htmlFor={id('consent')} className={styles.consentText}>
                  {copy.consent}
                </label>
              </div>
              <div className={styles.consentNote}>
                {consentError ? (
                  <p id={id('consent-error')} className={styles.error} data-testid="lead-consent-error">
                    {consentError}
                  </p>
                ) : null}
                <p id={id('notice')} className={styles.notice}>
                  {copy.notice}{' '}
                  <a href="/privacy" target="_blank" rel="noopener" className={styles.noticeLink}>
                    {copy.privacy}
                  </a>
                </p>
              </div>
            </div>

            {/* The honeypot: only a script fills it in. Off-screen (not display:none, which scripts skip), out of the tab order, out of the accessibility tree. */}
            <div className={styles.trap} aria-hidden="true">
              <input ref={trapRef} type="text" name="enquiry_ref" tabIndex={-1} autoComplete="off" data-testid="lead-trap" />
            </div>

            {/* The one live region. A failed send shows its message here; a failed field is read out here and shown under the field. */}
            <div role="alert" className={announcement.visible && announcement.text ? styles.alert : styles.srOnly} data-testid="lead-error">
              {announcement.text}
            </div>

            {fallbackHref ? (
              <div className={styles.fallback}>
                <p className={styles.fallbackLine}>{copy.fallback}</p>
                <a
                  href={fallbackHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={plain(styles.btn, styles.whatsapp, styles.small)}
                  data-testid="lead-fallback-whatsapp"
                >
                  <WhatsappMark />
                  {copy.whatsapp}
                </a>
              </div>
            ) : null}

            <button ref={submitRef} type="submit" className={plain(styles.btn, styles.primary)} disabled={sending} aria-busy={sending ? true : undefined} data-testid="lead-submit">
              {sending ? copy.sending : copy.submit}
            </button>
          </form>
        )}
      </div>
    </dialog>
  );
}
