-- Expand profiles with professional identity and preferred AI client.
-- Column-level grants keep id/created_at immutable for authenticated users.

alter table public.profiles
  add column if not exists headline text not null default '',
  add column if not exists bio text not null default '',
  add column if not exists organization text not null default '',
  add column if not exists preferred_client text not null default 'cursor',
  add column if not exists preferred_model text not null default '';

alter table public.profiles drop constraint if exists profiles_headline_len;
alter table public.profiles drop constraint if exists profiles_bio_len;
alter table public.profiles drop constraint if exists profiles_organization_len;
alter table public.profiles drop constraint if exists profiles_preferred_client_check;
alter table public.profiles drop constraint if exists profiles_preferred_model_len;

alter table public.profiles
  add constraint profiles_headline_len check (char_length(headline) <= 120),
  add constraint profiles_bio_len check (char_length(bio) <= 500),
  add constraint profiles_organization_len check (char_length(organization) <= 80),
  add constraint profiles_preferred_client_check check (
    preferred_client in ('cursor', 'claude', 'chatgpt', 'local', 'other')
  ),
  add constraint profiles_preferred_model_len check (char_length(preferred_model) <= 80);

revoke update on table public.profiles from authenticated;
grant update (
  display_name,
  headline,
  bio,
  organization,
  preferred_client,
  preferred_model,
  updated_at
) on table public.profiles to authenticated;
