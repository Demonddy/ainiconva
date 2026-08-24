-- Operator console: private admin roster, blocks, audit, and metadata-only RPCs.
-- Conversation bodies stay encrypted. These functions never return message content.

create table if not exists private.app_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null
);

create table if not exists private.user_blocks (
  user_id uuid primary key references auth.users (id) on delete cascade,
  blocked_at timestamptz not null default now(),
  blocked_by uuid references auth.users (id) on delete set null,
  reason text not null default '',
  constraint user_blocks_reason_len check (char_length(reason) <= 280)
);

create table if not exists private.admin_audit (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint admin_audit_action_len check (char_length(action) between 1 and 64),
  constraint admin_audit_target_type_len check (char_length(target_type) between 1 and 32)
);

create index if not exists admin_audit_created_idx on private.admin_audit (created_at desc);

alter table private.app_admins enable row level security;
alter table private.user_blocks enable row level security;
alter table private.admin_audit enable row level security;

revoke all on table private.app_admins from public, anon, authenticated;
revoke all on table private.user_blocks from public, anon, authenticated;
revoke all on table private.admin_audit from public, anon, authenticated;
grant select, insert, update, delete on table private.app_admins to postgres, service_role;
grant select, insert, update, delete on table private.user_blocks to postgres, service_role;
grant select, insert, update, delete on table private.admin_audit to postgres, service_role;

-- Operators are granted explicitly via Admin → Operators or SQL.
-- Do not auto-promote accounts here.

create or replace function private.is_app_admin(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.app_admins a where a.user_id = p_user_id
  );
$$;

revoke all on function private.is_app_admin(uuid) from public, anon, authenticated;
grant execute on function private.is_app_admin(uuid) to postgres, service_role;

create or replace function private.is_user_blocked(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.user_blocks b where b.user_id = p_user_id
  );
$$;

revoke all on function private.is_user_blocked(uuid) from public, anon, authenticated;
grant execute on function private.is_user_blocked(uuid) to postgres, service_role;

create or replace function public.is_user_blocked(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_user_blocked(p_user_id);
$$;

revoke all on function public.is_user_blocked(uuid) from public, anon, authenticated;
grant execute on function public.is_user_blocked(uuid) to service_role;

create or replace function private.require_app_admin()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;
  if not private.is_app_admin(uid) then
    raise exception 'not authorized';
  end if;
  return uid;
end;
$$;

revoke all on function private.require_app_admin() from public, anon, authenticated;

create or replace function private.admin_audit_write(
  p_actor uuid,
  p_action text,
  p_target_type text,
  p_target_id text,
  p_detail jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into private.admin_audit (actor_id, action, target_type, target_id, detail)
  values (p_actor, p_action, p_target_type, p_target_id, coalesce(p_detail, '{}'::jsonb));
end;
$$;

revoke all on function private.admin_audit_write(uuid, text, text, text, jsonb) from public, anon, authenticated;

create or replace function private.admin_search_pattern(p_query text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  clean text;
begin
  clean := left(trim(coalesce(p_query, '')), 80);
  if clean = '' then
    return null;
  end if;
  clean := replace(replace(replace(clean, '\', ''), '%', ''), '_', '');
  if clean = '' then
    return null;
  end if;
  return '%' || clean || '%';
end;
$$;

revoke all on function private.admin_search_pattern(text) from public, anon, authenticated;

create or replace function private.admin_page_limit(p_limit integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select greatest(1, least(coalesce(p_limit, 40), 100));
$$;

revoke all on function private.admin_page_limit(integer) from public, anon, authenticated;

create or replace function public.admin_gate()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  admin_count integer;
  oldest uuid;
begin
  if uid is null then
    return jsonb_build_object('is_admin', false, 'can_bootstrap', false);
  end if;
  if private.is_app_admin(uid) then
    return jsonb_build_object('is_admin', true, 'can_bootstrap', false);
  end if;
  select count(*)::int into admin_count from private.app_admins;
  select id into oldest from auth.users order by created_at asc limit 1;
  return jsonb_build_object(
    'is_admin', false,
    'can_bootstrap', admin_count = 0 and oldest is not distinct from uid
  );
end;
$$;

revoke all on function public.admin_gate() from public, anon;
grant execute on function public.admin_gate() to authenticated;

create or replace function public.admin_bootstrap()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  oldest uuid;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;
  if exists (select 1 from private.app_admins) then
    raise exception 'not authorized';
  end if;
  select id into oldest from auth.users order by created_at asc limit 1;
  if oldest is distinct from uid then
    raise exception 'not authorized';
  end if;
  insert into private.app_admins (user_id, created_by) values (uid, uid);
  perform private.admin_audit_write(uid, 'bootstrap_operator', 'user', uid::text, '{}'::jsonb);
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.admin_bootstrap() from public, anon;
grant execute on function public.admin_bootstrap() to authenticated;

create or replace function public.admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  actor uuid;
begin
  actor := private.require_app_admin();
  return jsonb_build_object(
    'generated_at', now(),
    'accounts', jsonb_build_object(
      'total', (select count(*)::int from auth.users),
      'last_7d', (select count(*)::int from auth.users where created_at >= now() - interval '7 days'),
      'blocked', (select count(*)::int from private.user_blocks),
      'operators', (select count(*)::int from private.app_admins)
    ),
    'sessions', jsonb_build_object(
      'total', (select count(*)::int from public.sessions),
      'last_7d', (select count(*)::int from public.sessions where created_at >= now() - interval '7 days'),
      'active', (select count(*)::int from public.sessions where status = 'active'),
      'kept', (select count(*)::int from public.sessions where status = 'kept'),
      'archived', (select count(*)::int from public.sessions where status = 'archived'),
      'shared', (select count(*)::int from public.sessions where share_secret_hash is not null)
    ),
    'messages', jsonb_build_object(
      'total', (select count(*)::int from public.messages)
    ),
    'tokens', jsonb_build_object(
      'active', (select count(*)::int from public.access_tokens where revoked_at is null),
      'revoked', (select count(*)::int from public.access_tokens where revoked_at is not null),
      'used_7d', (
        select count(*)::int from public.access_tokens
        where revoked_at is null and last_used_at >= now() - interval '7 days'
      )
    ),
    'keeps', (select count(*)::int from public.keeps),
    'encryption', jsonb_build_object(
      'master_key_present', exists (select 1 from private.message_crypto where id = 1 and master_key is not null),
      'user_keys', (select count(*)::int from private.user_data_keys)
    ),
    'platforms', coalesce((
      select jsonb_agg(jsonb_build_object('platform', source_platform, 'count', cnt) order by cnt desc)
      from (
        select source_platform, count(*)::int as cnt
        from public.sessions
        group by source_platform
      ) p
    ), '[]'::jsonb),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object(
        'day', day::text,
        'accounts', (select count(*)::int from auth.users u where u.created_at::date = day),
        'sessions', (select count(*)::int from public.sessions s where s.created_at::date = day)
      ) order by day)
      from generate_series((current_date - 13), current_date, interval '1 day') as g(ts)
      cross join lateral (select ts::date as day) x
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.admin_overview() from public, anon;
grant execute on function public.admin_overview() to authenticated;

create or replace function public.admin_list_users(p_query text default '', p_limit integer default 40, p_offset integer default 0)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  actor uuid;
  pattern text;
  lim integer;
  off integer;
  total integer;
  items jsonb;
begin
  actor := private.require_app_admin();
  pattern := private.admin_search_pattern(p_query);
  lim := private.admin_page_limit(p_limit);
  off := greatest(coalesce(p_offset, 0), 0);

  select count(*)::int into total
  from auth.users u
  left join public.profiles p on p.id = u.id
  where pattern is null
    or u.email ilike pattern
    or coalesce(p.display_name, '') ilike pattern
    or coalesce(p.organization, '') ilike pattern
    or u.id::text ilike pattern;

  select coalesce(jsonb_agg(to_jsonb(row) order by row.created_at desc), '[]'::jsonb)
  into items
  from (
    select
      u.id,
      u.email,
      u.created_at,
      u.last_sign_in_at,
      (u.email_confirmed_at is not null) as email_confirmed,
      coalesce(p.display_name, '') as display_name,
      coalesce(p.organization, '') as organization,
      coalesce(p.preferred_client, 'cursor') as preferred_client,
      (b.user_id is not null) as blocked,
      coalesce(b.reason, '') as block_reason,
      private.is_app_admin(u.id) as is_operator,
      (select count(*)::int from public.sessions s where s.user_id = u.id) as session_count,
      (select count(*)::int from public.messages m where m.user_id = u.id) as message_count,
      (select count(*)::int from public.access_tokens t where t.user_id = u.id and t.revoked_at is null) as token_count
    from auth.users u
    left join public.profiles p on p.id = u.id
    left join private.user_blocks b on b.user_id = u.id
    where pattern is null
      or u.email ilike pattern
      or coalesce(p.display_name, '') ilike pattern
      or coalesce(p.organization, '') ilike pattern
      or u.id::text ilike pattern
    order by u.created_at desc
    limit lim offset off
  ) row;

  return jsonb_build_object('total', total, 'items', items);
end;
$$;

revoke all on function public.admin_list_users(text, integer, integer) from public, anon;
grant execute on function public.admin_list_users(text, integer, integer) to authenticated;

create or replace function public.admin_list_sessions(p_query text default '', p_limit integer default 40, p_offset integer default 0)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  actor uuid;
  pattern text;
  lim integer;
  off integer;
  total integer;
  items jsonb;
begin
  actor := private.require_app_admin();
  pattern := private.admin_search_pattern(p_query);
  lim := private.admin_page_limit(p_limit);
  off := greatest(coalesce(p_offset, 0), 0);

  select count(*)::int into total
  from public.sessions s
  join auth.users u on u.id = s.user_id
  left join public.profiles p on p.id = s.user_id
  where pattern is null
    or s.title ilike pattern
    or s.slug ilike pattern
    or s.source_platform ilike pattern
    or coalesce(s.source_model, '') ilike pattern
    or u.email ilike pattern
    or s.id::text ilike pattern;

  select coalesce(jsonb_agg(to_jsonb(row) order by row.updated_at desc), '[]'::jsonb)
  into items
  from (
    select
      s.id,
      s.user_id,
      u.email,
      coalesce(p.display_name, '') as display_name,
      s.slug,
      s.title,
      s.status,
      s.source_platform,
      s.source_model,
      s.created_at,
      s.updated_at,
      (s.share_secret_hash is not null) as has_share,
      (select count(*)::int from public.messages m where m.session_id = s.id) as message_count,
      exists (select 1 from public.keeps k where k.session_id = s.id and k.user_id = s.user_id) as kept
    from public.sessions s
    join auth.users u on u.id = s.user_id
    left join public.profiles p on p.id = s.user_id
    where pattern is null
      or s.title ilike pattern
      or s.slug ilike pattern
      or s.source_platform ilike pattern
      or coalesce(s.source_model, '') ilike pattern
      or u.email ilike pattern
      or s.id::text ilike pattern
    order by s.updated_at desc
    limit lim offset off
  ) row;

  return jsonb_build_object('total', total, 'items', items);
end;
$$;

revoke all on function public.admin_list_sessions(text, integer, integer) from public, anon;
grant execute on function public.admin_list_sessions(text, integer, integer) to authenticated;

create or replace function public.admin_list_tokens(p_query text default '', p_limit integer default 40, p_offset integer default 0)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  actor uuid;
  pattern text;
  lim integer;
  off integer;
  total integer;
  items jsonb;
begin
  actor := private.require_app_admin();
  pattern := private.admin_search_pattern(p_query);
  lim := private.admin_page_limit(p_limit);
  off := greatest(coalesce(p_offset, 0), 0);

  select count(*)::int into total
  from public.access_tokens t
  join auth.users u on u.id = t.user_id
  where pattern is null
    or t.name ilike pattern
    or t.token_prefix ilike pattern
    or u.email ilike pattern;

  select coalesce(jsonb_agg(to_jsonb(row) order by row.created_at desc), '[]'::jsonb)
  into items
  from (
    select
      t.id,
      t.user_id,
      u.email,
      t.name,
      t.token_prefix,
      t.last_used_at,
      t.revoked_at,
      t.created_at
    from public.access_tokens t
    join auth.users u on u.id = t.user_id
    where pattern is null
      or t.name ilike pattern
      or t.token_prefix ilike pattern
      or u.email ilike pattern
    order by t.created_at desc
    limit lim offset off
  ) row;

  return jsonb_build_object('total', total, 'items', items);
end;
$$;

revoke all on function public.admin_list_tokens(text, integer, integer) from public, anon;
grant execute on function public.admin_list_tokens(text, integer, integer) to authenticated;

create or replace function public.admin_health()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  actor uuid;
begin
  actor := private.require_app_admin();
  return jsonb_build_object(
    'encryption', jsonb_build_object(
      'master_key_present', exists (select 1 from private.message_crypto where id = 1 and char_length(master_key) > 0),
      'user_keys', (select count(*)::int from private.user_data_keys),
      'accounts', (select count(*)::int from auth.users)
    ),
    'rate_limits', coalesce((
      select jsonb_agg(jsonb_build_object(
        'bucket', r.bucket,
        'hit_count', r.hit_count,
        'window_start', r.window_start
      ) order by r.hit_count desc)
      from (
        select bucket, hit_count, window_start
        from private.api_rate_limits
        order by hit_count desc
        limit 40
      ) r
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.admin_health() from public, anon;
grant execute on function public.admin_health() to authenticated;

create or replace function public.admin_list_audit(p_limit integer default 50, p_offset integer default 0)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  actor uuid;
  lim integer;
  off integer;
  total integer;
  items jsonb;
begin
  actor := private.require_app_admin();
  lim := private.admin_page_limit(p_limit);
  off := greatest(coalesce(p_offset, 0), 0);

  select count(*)::int into total from private.admin_audit;

  select coalesce(jsonb_agg(to_jsonb(row) order by row.created_at desc), '[]'::jsonb)
  into items
  from (
    select
      a.id,
      a.actor_id,
      au.email as actor_email,
      a.action,
      a.target_type,
      a.target_id,
      a.detail,
      a.created_at
    from private.admin_audit a
    left join auth.users au on au.id = a.actor_id
    order by a.created_at desc
    limit lim offset off
  ) row;

  return jsonb_build_object('total', total, 'items', items);
end;
$$;

revoke all on function public.admin_list_audit(integer, integer) from public, anon;
grant execute on function public.admin_list_audit(integer, integer) to authenticated;

create or replace function public.admin_list_operators()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  actor uuid;
begin
  actor := private.require_app_admin();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'user_id', a.user_id,
      'email', u.email,
      'display_name', coalesce(p.display_name, ''),
      'created_at', a.created_at
    ) order by a.created_at asc)
    from private.app_admins a
    join auth.users u on u.id = a.user_id
    left join public.profiles p on p.id = a.user_id
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.admin_list_operators() from public, anon;
grant execute on function public.admin_list_operators() to authenticated;

create or replace function private.revoke_user_shares(p_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  update public.sessions
  set share_secret_hash = null, share_secret_enc = null
  where user_id = p_user_id and share_secret_hash is not null;
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke all on function private.revoke_user_shares(uuid) from public, anon, authenticated;

create or replace function public.admin_set_user_blocked(p_user_id uuid, p_blocked boolean, p_reason text default '')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid;
  reason text;
  shares integer := 0;
begin
  actor := private.require_app_admin();
  if p_user_id is null then
    raise exception 'user required';
  end if;
  if p_user_id = actor then
    raise exception 'cannot block yourself';
  end if;
  if private.is_app_admin(p_user_id) then
    raise exception 'cannot block an operator';
  end if;
  reason := left(trim(coalesce(p_reason, '')), 280);

  if p_blocked then
    insert into private.user_blocks (user_id, blocked_by, reason)
    values (p_user_id, actor, reason)
    on conflict (user_id) do update
      set blocked_at = now(), blocked_by = actor, reason = excluded.reason;
    update public.access_tokens
    set revoked_at = now()
    where user_id = p_user_id and revoked_at is null;
    shares := private.revoke_user_shares(p_user_id);
    update auth.users set banned_until = 'infinity' where id = p_user_id;
    delete from auth.sessions where user_id = p_user_id;
  else
    delete from private.user_blocks where user_id = p_user_id;
    update auth.users set banned_until = null where id = p_user_id;
  end if;

  perform private.admin_audit_write(
    actor,
    case when p_blocked then 'block_user' else 'unblock_user' end,
    'user',
    p_user_id::text,
    jsonb_build_object('reason', reason, 'shares_revoked', shares)
  );
  return jsonb_build_object('ok', true, 'blocked', p_blocked, 'shares_revoked', shares);
end;
$$;

revoke all on function public.admin_set_user_blocked(uuid, boolean, text) from public, anon;
grant execute on function public.admin_set_user_blocked(uuid, boolean, text) to authenticated;

create or replace function public.admin_revoke_token(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid;
  updated integer;
begin
  actor := private.require_app_admin();
  update public.access_tokens
  set revoked_at = now()
  where id = p_id and revoked_at is null;
  get diagnostics updated = row_count;
  if updated = 0 then
    raise exception 'token not found';
  end if;
  perform private.admin_audit_write(actor, 'revoke_token', 'token', p_id::text, '{}'::jsonb);
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.admin_revoke_token(uuid) from public, anon;
grant execute on function public.admin_revoke_token(uuid) to authenticated;

create or replace function public.admin_revoke_share(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid;
  updated integer;
begin
  actor := private.require_app_admin();
  update public.sessions
  set share_secret_hash = null, share_secret_enc = null
  where id = p_id and share_secret_hash is not null;
  get diagnostics updated = row_count;
  if updated = 0 then
    raise exception 'share link not found';
  end if;
  perform private.admin_audit_write(actor, 'revoke_share', 'session', p_id::text, '{}'::jsonb);
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.admin_revoke_share(uuid) from public, anon;
grant execute on function public.admin_revoke_share(uuid) to authenticated;

create or replace function public.admin_set_session_status(p_id uuid, p_status text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid;
  updated integer;
begin
  actor := private.require_app_admin();
  if p_status not in ('active', 'archived') then
    raise exception 'invalid status';
  end if;
  update public.sessions set status = p_status where id = p_id;
  get diagnostics updated = row_count;
  if updated = 0 then
    raise exception 'session not found';
  end if;
  perform private.admin_audit_write(
    actor,
    'set_session_status',
    'session',
    p_id::text,
    jsonb_build_object('status', p_status)
  );
  return jsonb_build_object('ok', true, 'status', p_status);
end;
$$;

revoke all on function public.admin_set_session_status(uuid, text) from public, anon;
grant execute on function public.admin_set_session_status(uuid, text) to authenticated;

create or replace function public.admin_grant_operator(p_email text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid;
  target uuid;
  clean text;
begin
  actor := private.require_app_admin();
  clean := lower(trim(coalesce(p_email, '')));
  if clean = '' or char_length(clean) > 320 then
    raise exception 'email required';
  end if;
  select id into target from auth.users where lower(email) = clean;
  if target is null then
    raise exception 'user not found';
  end if;
  if private.is_user_blocked(target) then
    raise exception 'cannot grant a blocked account';
  end if;
  insert into private.app_admins (user_id, created_by)
  values (target, actor)
  on conflict (user_id) do nothing;
  perform private.admin_audit_write(actor, 'grant_operator', 'user', target::text, jsonb_build_object('email', clean));
  return jsonb_build_object('ok', true, 'user_id', target);
end;
$$;

revoke all on function public.admin_grant_operator(text) from public, anon;
grant execute on function public.admin_grant_operator(text) to authenticated;

create or replace function public.admin_revoke_operator(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid;
  remaining integer;
begin
  actor := private.require_app_admin();
  if p_user_id is null then
    raise exception 'user required';
  end if;
  if p_user_id = actor then
    raise exception 'cannot remove yourself';
  end if;
  select count(*)::int into remaining from private.app_admins;
  if remaining <= 1 then
    raise exception 'cannot remove the last operator';
  end if;
  delete from private.app_admins where user_id = p_user_id;
  if not found then
    raise exception 'operator not found';
  end if;
  perform private.admin_audit_write(actor, 'revoke_operator', 'user', p_user_id::text, '{}'::jsonb);
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.admin_revoke_operator(uuid) from public, anon;
grant execute on function public.admin_revoke_operator(uuid) to authenticated;
