-- Store the signed-in UI language on profiles and allow users to update it.

alter table public.profiles
  add column if not exists locale text not null default 'en';

alter table public.profiles drop constraint if exists profiles_locale_check;
alter table public.profiles
  add constraint profiles_locale_check check (
    locale in ('en', 'es', 'zh-CN', 'fr', 'de', 'ja', 'pt-BR', 'ko', 'ar', 'hi', 'ru')
  );

revoke update on table public.profiles from authenticated;
grant update (
  display_name,
  headline,
  bio,
  organization,
  preferred_client,
  preferred_model,
  locale,
  updated_at
) on table public.profiles to authenticated;
