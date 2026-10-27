# Auth email templates

Ainiconva branded HTML for every Supabase Auth email lives in `supabase/templates/`. Local CLI / Mailpit picks them up from `supabase/config.toml`. The hosted project does **not** read those files automatically — paste or PATCH them into the Auth email settings.

## Authentication emails

| Email | In-app page | Template |
| --- | --- | --- |
| Confirm sign up | `/auth/confirm` | `confirmation.html` |
| Invite user | `/auth/invite` | `invite.html` |
| Magic link / OTP | `/auth/magic` | `magic_link.html` |
| Change email | `/auth/change-email` | `email_change.html` |
| Reset password | `/reset-password` | `recovery.html` |
| Reauthentication | `/auth/reauthenticate` | `reauthentication.html` |

Each authentication email has the Ainiconva mark (`{{ .SiteURL }}/logo-mark.jpg`), a primary button to the matching page (`token_hash` + `type`), and a one-time code for when the link is prefetched or opened on another device.

## Security notifications

Enable these on the hosted project so password, email, and authenticator changes are visible to the account owner:

- `password_changed.html`
- `email_changed.html`
- `mfa_enrolled.html`
- `mfa_unenrolled.html`

## Hosted project (Dashboard)

1. Open [Authentication → Email Templates](https://supabase.com/dashboard/project/tbynfezctaigvtyqkkll/auth/templates).
2. For each authentication template, paste the matching HTML and subject from `config.toml`.
3. Open [Authentication → Settings](https://supabase.com/dashboard/project/tbynfezctaigvtyqkkll/auth/url-configuration) and set **Site URL** to `https://ainiconva.com` (or the current Workers origin).
4. Add redirect URLs:

   - `https://ainiconva.com/auth/confirm`
   - `https://ainiconva.com/auth/invite`
   - `https://ainiconva.com/auth/magic`
   - `https://ainiconva.com/auth/change-email`
   - `https://ainiconva.com/auth/reauthenticate`
   - `https://ainiconva.com/reset-password`
   - the same paths on `www.ainiconva.com` and any `*.workers.dev` preview origin you use

5. Under Email / security notifications, enable password changed, email changed, and MFA enrolled/unenrolled.

## Hosted project (Management API)

From the repo root, with a [personal access token](https://supabase.com/dashboard/account/tokens):

```bash
$env:SUPABASE_ACCESS_TOKEN = "sbp_..."
$env:PROJECT_REF = "tbynfezctaigvtyqkkll"
node scripts/apply-auth-email-templates.mjs
```

Do not commit the token.

## Local

```bash
npx supabase start
```

Mailpit shows the rendered templates. Restart the stack after editing HTML or `config.toml`.
