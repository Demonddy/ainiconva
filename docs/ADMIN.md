# Ainiconva operator console

The web app includes `/admin` for people who run the service. It is for support, abuse, and platform health — not for reading other people’s chats.

## What operators can see and do

- Account list (email, display name, last sign-in, session/token counts)
- Session metadata (title, platform, status, message count, whether a share link exists)
- MCP token prefixes and last-used times
- Rate-limit buckets and encryption coverage
- An audit log of privileged actions

Actions: block or unblock an account (revokes their tokens and share links, bans sign-in), revoke a token, revoke a share link, archive a session, grant or remove other operators.

Encrypted message bodies are never returned by these RPCs.

## Access control

Operators live in `private.app_admins`. That table is not exposed through PostgREST and is not a field on `profiles`, so a user cannot promote themselves.

Grant the first operator in SQL (Supabase SQL editor):

```sql
insert into private.app_admins (user_id)
select id from auth.users where lower(email) = 'you@example.com';
```

After that, add more operators from **Admin → Operators**.

Non-operators who open `/admin` are sent back to the library. The admin link appears in the sidebar and profile **only** for accounts in `private.app_admins`.
