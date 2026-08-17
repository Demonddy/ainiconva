-- Ainiconva initial schema: sessions, messages, keeps, hashed PATs, RLS.

create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;
revoke all on schema private from public;
revoke all on schema private from anon, authenticated;
grant usage on schema private to postgres, service_role;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_len check (char_length(display_name) <= 80)
);

alter table public.profiles enable row level security;

create policy "profiles_select_own"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

revoke all on table public.profiles from anon;
grant select on table public.profiles to authenticated;
revoke update on table public.profiles from authenticated;
grant update (display_name, updated_at) on table public.profiles to authenticated;

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  slug text not null,
  title text not null,
  source_platform text not null default 'ainiconva',
  source_model text,
  status text not null default 'active',
  parent_id uuid references public.sessions (id) on delete set null,
  summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sessions_title_len check (char_length(title) between 1 and 200),
  constraint sessions_slug_len check (char_length(slug) between 1 and 80),
  constraint sessions_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint sessions_status_check check (status in ('active', 'kept', 'archived')),
  constraint sessions_platform_len check (char_length(source_platform) between 1 and 40),
  constraint sessions_model_len check (source_model is null or char_length(source_model) <= 80),
  constraint sessions_summary_len check (summary is null or char_length(summary) <= 2000),
  constraint sessions_user_slug unique (user_id, slug)
);

create index sessions_user_updated_idx on public.sessions (user_id, updated_at desc);
create index sessions_parent_idx on public.sessions (parent_id);

alter table public.sessions enable row level security;

create policy "sessions_select_own"
  on public.sessions for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "sessions_insert_own"
  on public.sessions for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "sessions_update_own"
  on public.sessions for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "sessions_delete_own"
  on public.sessions for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on table public.sessions from anon;
grant select, insert, update, delete on table public.sessions to authenticated;

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null,
  content text not null,
  model text,
  seq integer not null,
  created_at timestamptz not null default now(),
  constraint messages_role_check check (role in ('system', 'user', 'assistant')),
  constraint messages_content_len check (char_length(content) between 1 and 100000),
  constraint messages_seq_positive check (seq >= 0),
  constraint messages_model_len check (model is null or char_length(model) <= 80),
  constraint messages_session_seq unique (session_id, seq)
);

create index messages_session_seq_idx on public.messages (session_id, seq);
create index messages_user_idx on public.messages (user_id);

alter table public.messages enable row level security;

create policy "messages_select_own"
  on public.messages for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "messages_insert_own"
  on public.messages for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.sessions s
      where s.id = session_id and s.user_id = (select auth.uid())
    )
  );

create policy "messages_update_own"
  on public.messages for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.sessions s
      where s.id = session_id and s.user_id = (select auth.uid())
    )
  );

create policy "messages_delete_own"
  on public.messages for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on table public.messages from anon;
grant select, insert, update, delete on table public.messages to authenticated;

create table public.keeps (
  user_id uuid not null references auth.users (id) on delete cascade,
  session_id uuid not null references public.sessions (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, session_id)
);

alter table public.keeps enable row level security;

create policy "keeps_select_own"
  on public.keeps for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "keeps_insert_own"
  on public.keeps for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.sessions s
      where s.id = session_id and s.user_id = (select auth.uid())
    )
  );

create policy "keeps_delete_own"
  on public.keeps for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on table public.keeps from anon;
grant select, insert, delete on table public.keeps to authenticated;

create table public.access_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  token_prefix text not null,
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  constraint access_tokens_name_len check (char_length(name) between 1 and 80),
  constraint access_tokens_prefix_len check (char_length(token_prefix) between 8 and 24)
);

create index access_tokens_user_idx on public.access_tokens (user_id);

alter table public.access_tokens enable row level security;

create policy "access_tokens_select_own"
  on public.access_tokens for select to authenticated
  using ((select auth.uid()) = user_id);

revoke all on table public.access_tokens from anon;
grant select on table public.access_tokens to authenticated;
revoke insert, update, delete on table public.access_tokens from anon, authenticated;

create table private.access_token_secrets (
  token_id uuid primary key references public.access_tokens (id) on delete cascade,
  token_hash text not null unique
);

create table private.api_rate_limits (
  bucket text primary key,
  window_start timestamptz not null default now(),
  hit_count integer not null default 0
);

create or replace function private.set_updated_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger sessions_set_updated_at
  before update on public.sessions
  for each row execute function private.set_updated_at();

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

create or replace function private.prevent_user_id_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.user_id is distinct from old.user_id then
    raise exception 'cannot change user_id';
  end if;
  return new;
end;
$$;

create trigger sessions_immutable_user
  before update on public.sessions
  for each row execute function private.prevent_user_id_change();

create trigger messages_immutable_user
  before update on public.messages
  for each row execute function private.prevent_user_id_change();

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(split_part(new.email, '@', 1), 'user')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create or replace function public.create_access_token(p_name text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  new_id uuid := gen_random_uuid();
  raw bytea;
  plaintext text;
  digest text;
  prefix text;
  clean_name text;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;
  clean_name := trim(p_name);
  if clean_name is null or char_length(clean_name) < 1 or char_length(clean_name) > 80 then
    raise exception 'invalid token name';
  end if;
  raw := extensions.gen_random_bytes(32);
  plaintext := 'ain_live_' || encode(raw, 'hex');
  digest := encode(extensions.digest(convert_to(plaintext, 'utf8'), 'sha256'), 'hex');
  prefix := left(plaintext, 16);
  insert into public.access_tokens (id, user_id, name, token_prefix)
  values (new_id, uid, clean_name, prefix);
  insert into private.access_token_secrets (token_id, token_hash)
  values (new_id, digest);
  return jsonb_build_object(
    'id', new_id,
    'token', plaintext,
    'token_prefix', prefix
  );
end;
$$;

revoke all on function public.create_access_token(text) from public;
grant execute on function public.create_access_token(text) to authenticated;

create or replace function public.revoke_access_token(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;
  update public.access_tokens
  set revoked_at = now()
  where id = p_id and user_id = uid and revoked_at is null;
end;
$$;

revoke all on function public.revoke_access_token(uuid) from public;
grant execute on function public.revoke_access_token(uuid) to authenticated;

create or replace function private.verify_access_token(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid;
  digest text;
  tid uuid;
begin
  if p_token is null or p_token !~ '^ain_live_[0-9a-f]{64}$' then
    return null;
  end if;
  digest := encode(extensions.digest(convert_to(p_token, 'utf8'), 'sha256'), 'hex');
  select t.user_id, t.id into uid, tid
  from private.access_token_secrets s
  join public.access_tokens t on t.id = s.token_id
  where s.token_hash = digest
    and t.revoked_at is null;
  if uid is not null then
    update public.access_tokens set last_used_at = now() where id = tid;
  end if;
  return uid;
end;
$$;

revoke all on function private.verify_access_token(text) from public, anon, authenticated;
grant execute on function private.verify_access_token(text) to service_role;

create or replace function private.hit_rate_limit(p_bucket text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  rec private.api_rate_limits%rowtype;
begin
  if p_bucket is null or char_length(p_bucket) > 200 then
    return false;
  end if;
  insert into private.api_rate_limits (bucket, window_start, hit_count)
  values (p_bucket, now(), 1)
  on conflict (bucket) do update
    set hit_count = case
      when private.api_rate_limits.window_start < now() - make_interval(secs => p_window_seconds)
        then 1
      else private.api_rate_limits.hit_count + 1
    end,
    window_start = case
      when private.api_rate_limits.window_start < now() - make_interval(secs => p_window_seconds)
        then now()
      else private.api_rate_limits.window_start
    end
  returning * into rec;
  return rec.hit_count <= p_limit;
end;
$$;

revoke all on function private.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function private.hit_rate_limit(text, integer, integer) to service_role;

create or replace view public.session_list
with (security_invoker = true) as
select
  s.id,
  s.user_id,
  s.slug,
  s.title,
  s.source_platform,
  s.source_model,
  s.status,
  s.parent_id,
  s.summary,
  s.created_at,
  s.updated_at,
  (select count(*)::int from public.messages m where m.session_id = s.id) as message_count,
  exists (
    select 1 from public.keeps k
    where k.session_id = s.id and k.user_id = (select auth.uid())
  ) as kept
from public.sessions s;

revoke all on table public.session_list from anon;
grant select on table public.session_list to authenticated;
