# Accounts and passwords

How people get into the system, and what each side can do about a forgotten or old password.

## Who signs in where

| Who | Sign-in page | What they get |
|---|---|---|
| Company staff (our team) | `/platform/login` | The company portal: customers, plans, team, settings |
| A restaurant's owner and staff | `/admin/login` | That restaurant's back office, or the kitchen screen |
| Guests | none | They scan the QR code and see the menu |

## Handing over a login (no email needed)

The built-in mailer allows two emails an hour, so nothing here depends on email. When an account is created, the person doing the
handover sees an **ID (the email address) and a temporary password, once**, with Copy buttons and a WhatsApp message in the language the
recipient reads.

- **New restaurant:** company portal → Customers → Add customer. The owner's login is shown when the customer is created. It can be made
  again from the customer's page (Team section: *Create owner login* / *Reset password*).
- **Restaurant staff:** restaurant admin → Staff → Invite. A manager can invite everyone except an owner.
- **Company team:** company portal → Team → Add team member (company owners only).

The temporary password is marked `must_change_password`. The first time the person signs in they are sent to *Choose your own password*
(`/admin/set-password?first=1` or `/platform/set-password?first=1`) and the mark is cleared.

### Safety rules (they are enforced on the server)

- An address that **already has an account** is added to the team with **no password**. Nobody is given access to an account that exists
  already; that person signs in with their own password. (Without this rule any restaurant could invite a stranger's address and take over
  their account.)
- A password is made only for a new address, or one that was invited but never used and belongs to no other restaurant.
- Resetting someone's password is refused (`shared-account`) when they also belong to another restaurant. They use *Forgot password*.
- Company staff addresses are never made restaurant owners, and a restaurant account is never turned into company staff.
- A restaurant manager cannot reset an owner's password. A company *support* person cannot add or reset team members, and nobody can reset
  their own password through the company team screen (they use Settings).

## Change password (signed in)

Restaurant admin → **Settings → Account**, and company portal → **Settings → Account**. The current password is checked first, then the new
one is saved (10 characters minimum, same as the project's auth setting).

## Forgot password (signed out)

`/admin/forgot-password` and `/platform/forgot-password`, linked from both sign-in pages. The answer is always the same neutral message, so
nobody can find out which addresses have accounts. The email's link opens `/auth/confirm?token_hash=…&type=recovery`, which signs the
person in and sends them to *Choose a password*. If no email arrives, the owner (or the company) can reset the password from the team list.

### Supabase settings this relies on

- **Redirect allow-list** (`uri_allow_list`): the site address with `/**` (for local work: `http://localhost:3000/**`).
- **Recovery email template** must link to `{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=recovery`.
- **Site URL** must be the real production address.
- The built-in mailer is limited to two emails an hour: set up your own SMTP provider before relying on *Forgot password* in production.

## First company owner

Company staff are created from the command line the first time (there is nobody to add them yet):

```
node scripts/tenants.mjs platform-staff <email> owner
```

After that, company owners add their own team from the portal.

## Portal colour theme

Company staff choose a colour theme under **Settings → Appearance** (Black & white, Purple and 14 more). The choice is saved on their
account and follows them to any device. A restaurant's own brand colour is separate and lives in its Settings.
