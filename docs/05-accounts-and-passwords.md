# Accounts and passwords

How people get into the system, how a login is handed over, and what each side can do about a forgotten or old password.

## Who signs in where

| Who | Sign-in page | Login ID | What they get |
|---|---|---|---|
| Company staff (our team) | `/platform/login` | Email | The company portal: customers, plans, team, settings |
| A restaurant's owner and staff | `/admin/login` | 10-digit mobile number, plus an optional email | That restaurant's back office, or the kitchen screen |
| Guests | none | none | They scan the QR code and see the menu |

A restaurant person's **mobile number is required** and their **email is optional**. The ID shown and handed over is the email when there
is one, else the mobile number. The person can sign in with either (the sign-in field takes an email or 10 digits). Names can be in any
script (Gujarati, Hindi, English); a name no longer feeds the password.

A person with no email is a Supabase Auth user whose address is internal and never shown: `mobile-<10 digits>@phone.restaurant.local`
(their mobile number is kept in the user's metadata).

## Handing over a login

The built-in mailer allows two emails an hour, so nothing here depends on email. When an account is created, the person doing the
handover sees the **ID and a temporary password, once**, with Copy buttons and a WhatsApp message in the language the recipient reads.
The server does not log or keep the password.

- **The temporary password is random**: 12 characters, drawn from an alphabet without look-alikes (no `0 O 1 l I`), always with a capital,
  a small letter and a digit. It is never built from a name or a phone number.
- **New restaurant:** company portal, Customers, Add customer (owner name, mobile, optional email). The owner's login is shown when the
  customer is created. It can be made again from the customer's page (*Create owner login* / *Reset password*).
- **Restaurant staff:** restaurant admin, Staff, Invite (name, mobile, optional email, role). A manager can invite everyone except an owner.
- **Company team:** company portal, Team, Add team member (company owners only; name and email).

The temporary password is marked `must_change_password`. The first time the person signs in they are sent to *Choose your own password*
(`/admin/set-password?first=1` or `/platform/set-password?first=1`) and the mark is cleared when they save.

### Safety rules (they are enforced on the server)

An account is **claimed** once the person has signed in and chosen their own password. A mobile number or email is only claimed by whoever
types it in, never verified, which is why these rules exist:

- A person who already has a **claimed** account (or is one of the company's people) is added to the team with **no password**. They sign in
  with their own.
- A person who has **not** claimed their account and is also on another restaurant's team is refused (`account-pending`): that other
  restaurant knows the temporary password and could otherwise sign in to this restaurant too. They must sign in and choose their own
  password first, or a different mobile or email is used. So a person can join a **second restaurant only after** their first sign-in.
- A person who has not claimed their account and belongs to no other restaurant gets a **new** temporary password (the old one stops working).
- A **restaurant** cannot reset the password of someone who also works at another restaurant (`shared-account`): the new password would open
  the other restaurant too. Only the **company** can (Customers → the customer → Team → *Reset password*), because it is trusted with all of
  them; this is also the way back for a person with no email. Company staff are never reset from a customer's page: use the company *Team* page.
- An email and a mobile number that belong to different accounts are refused (`account-conflict`).
- A company team address that already has an account is refused (`account-exists`); a restaurant account is never turned into company staff, and
  company staff are never made restaurant owners.
- A restaurant manager cannot reset an owner's password. A company *support* person cannot add or reset team members, and nobody can reset
  their own password through the company team screen (they use Settings).

## How signing in works

Restaurant sign-in, company sign-in and the "current password" check in *Change password* all use the same function,
`src/lib/auth/signInWithIdentifier.ts`:

- **Email:** the browser signs in to Supabase directly.
- **Mobile number:** the browser first tries the internal address `mobile-<10 digits>@phone.restaurant.local` (the login of accounts with no
  email). If Supabase answers "wrong credentials", it asks the server (`POST /api/auth/login`), which looks up the account behind that mobile
  number with the service key, signs in, and writes the session cookies. This covers a person who has an email but signs in with their
  mobile. The server must do it because handing someone's email to the browser would leak it. A rate-limited or unreachable first attempt
  stops there.
- The server answers `invalid-credentials` the same way for an unknown mobile number and a wrong password, so it cannot be used to find out
  who has an account.

**Why not always through the server:** a server-side sign-in reaches Supabase from one address, so Supabase's per-address sign-in rate limit
would be shared by every user and a few failed attempts could lock everybody out. Signing in from the browser keeps the limit per person. The
server route has its own best-effort throttle for what still reaches it: 10 attempts per 5 minutes per email or mobile number, per server
instance, then `429 rate-limited`; a successful sign-in resets the count.

After a sign-in the restaurant side reads the person's memberships (no restaurant, no access) and the company side asks the database whether
the person is company staff; anyone else is signed straight back out. The demo accounts never touch the network.

## Change password (signed in)

Restaurant admin, **Settings, Account**, and company portal, **Settings, Account**. The current password is checked first by signing in
again as the same person, then the new one is saved (10 characters minimum) and `must_change_password` is cleared.

## Forgot password (signed out)

`/admin/forgot-password` and `/platform/forgot-password`, linked from both sign-in pages.

- **An email** gets the same neutral message whether or not it has an account, so nobody can find out which addresses exist. The email's
  link opens `/auth/confirm?token_hash=...&type=recovery`, which signs the person in and sends them to *Choose a password*.
- **A mobile number** sends nothing: such accounts have no email to send a link to, so the page says to ask the administrator (the
  restaurant's owner, or the company) for a new temporary password, which they hand over as above. (If the account also has an email, the
  person can enter that instead.)

## Supabase settings and production checklist

- **Site URL** is the real production address.
- **Redirect allow-list** (`uri_allow_list`) holds the site address with `/**` (for local work: `http://localhost:3000/**`).
- **Recovery email template** links to `{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=recovery`.
- **SMTP:** set up your own provider before relying on *Forgot password* (the built-in mailer is limited to two emails an hour).
- **Authentication, Rate Limits** (Supabase dashboard): check the sign-in and email limits. They are per IP address, and every device behind one
  restaurant Wi-Fi shares one.
- **Minimum password length:** 10, the same as the screens enforce.

## First company owner

Company staff are created from the command line the first time (there is nobody to add them yet):

```
node scripts/tenants.mjs platform-staff <email> owner [password]
```

The password must be at least 10 characters; left out, a random one is made and printed once. The command does not force a password change,
so change a throwaway one under Settings, Account. After that, company owners add their own team from the portal.

## Portal colour theme

Company staff choose a colour theme under **Settings, Appearance** (Black & white, Purple and 14 more). The choice is saved on their
account and follows them to any device. A restaurant's own brand colour is separate and lives in its Settings.
