-- Update-link reads and writes wait for the session owner to approve.

create table if not exists public.session_write_requests (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  approved_until timestamptz,
  constraint session_write_requests_kind check (kind in ('read', 'write')),
  constraint session_write_requests_status check (status in ('pending', 'approved', 'denied'))
);

create index if not exists session_write_requests_session_idx
  on public.session_write_requests (session_id, created_at desc);
create index if not exists session_write_requests_user_pending_idx
  on public.session_write_requests (user_id, status, created_at desc);
create unique index if not exists session_write_requests_one_pending_idx
  on public.session_write_requests (session_id)
  where status = 'pending';

alter table public.session_write_requests enable row level security;

drop policy if exists "session_write_requests_select_own" on public.session_write_requests;
create policy "session_write_requests_select_own"
  on public.session_write_requests for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists mfa_satisfied on public.session_write_requests;
create policy mfa_satisfied
  on public.session_write_requests
  as restrictive
  for all
  to authenticated
  using (private.aal_satisfied())
  with check (private.aal_satisfied());

revoke all on table public.session_write_requests from anon, authenticated;
grant select on table public.session_write_requests to authenticated;
grant select, insert, update, delete on table public.session_write_requests to service_role;

create or replace function public.request_session_write_access(
  p_id uuid,
  p_secret text,
  p_kind text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner uuid;
  kind text := lower(coalesce(p_kind, 'read'));
  approved public.session_write_requests%rowtype;
  pending public.session_write_requests%rowtype;
  created public.session_write_requests%rowtype;
begin
  owner := private.verify_write_secret(p_id, p_secret);
  if owner is null then
    raise exception 'not found';
  end if;
  if kind not in ('read', 'write') then
    raise exception 'kind must be read or write';
  end if;

  select * into approved
  from public.session_write_requests
  where session_id = p_id
    and user_id = owner
    and status = 'approved'
    and approved_until > now()
  order by approved_until desc
  limit 1;
  if found then
    return jsonb_build_object(
      'status', 'approved',
      'request_id', approved.id,
      'approved_until', approved.approved_until
    );
  end if;

  select * into pending
  from public.session_write_requests
  where session_id = p_id
    and user_id = owner
    and status = 'pending'
  limit 1;
  if found then
    if pending.kind = 'read' and kind = 'write' then
      update public.session_write_requests
      set kind = 'write'
      where id = pending.id;
    end if;
    return jsonb_build_object(
      'status', 'pending',
      'request_id', pending.id
    );
  end if;

  begin
    insert into public.session_write_requests (session_id, user_id, kind, status)
    values (p_id, owner, kind, 'pending')
    returning * into created;
  exception
    when unique_violation then
      select * into pending
      from public.session_write_requests
      where session_id = p_id
        and user_id = owner
        and status = 'pending'
      limit 1;
      return jsonb_build_object(
        'status', 'pending',
        'request_id', pending.id
      );
  end;

  return jsonb_build_object(
    'status', 'pending',
    'request_id', created.id
  );
end;
$$;

revoke all on function public.request_session_write_access(uuid, text, text) from public, anon, authenticated;
grant execute on function public.request_session_write_access(uuid, text, text) to service_role;

create or replace function public.decide_session_write_request(p_id uuid, p_approve boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  req public.session_write_requests%rowtype;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;
  if not private.aal_satisfied() then
    raise exception 'mfa_required';
  end if;

  select * into req
  from public.session_write_requests
  where id = p_id and user_id = uid
  for update;
  if not found then
    raise exception 'not found';
  end if;
  if req.status <> 'pending' then
    raise exception 'request already decided';
  end if;

  if p_approve then
    update public.session_write_requests
    set status = 'approved',
        decided_at = now(),
        approved_until = now() + interval '1 hour'
    where id = req.id;
    return jsonb_build_object('ok', true, 'status', 'approved', 'approved_until', now() + interval '1 hour');
  end if;

  update public.session_write_requests
  set status = 'denied', decided_at = now(), approved_until = null
  where id = req.id;
  return jsonb_build_object('ok', true, 'status', 'denied');
end;
$$;

revoke all on function public.decide_session_write_request(uuid, boolean) from public, anon;
grant execute on function public.decide_session_write_request(uuid, boolean) to authenticated;

create or replace function public.apply_session_write(
  p_id uuid,
  p_secret text,
  p_mode text,
  p_messages jsonb
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner uuid;
  mode text := lower(coalesce(p_mode, 'append'));
  item jsonb;
  next_seq integer;
  total integer;
  role text;
  content text;
  model text;
begin
  owner := private.verify_write_secret(p_id, p_secret);
  if owner is null then
    raise exception 'not found';
  end if;
  if not exists (
    select 1
    from public.session_write_requests
    where session_id = p_id
      and user_id = owner
      and status = 'approved'
      and approved_until > now()
  ) then
    raise exception 'approval required';
  end if;
  if mode not in ('append', 'replace') then
    raise exception 'mode must be append or replace';
  end if;
  if p_messages is null or jsonb_typeof(p_messages) <> 'array' then
    raise exception 'messages must be an array';
  end if;
  total := jsonb_array_length(p_messages);
  if total < 1 or total > 1000 then
    raise exception 'messages must contain 1–1000 items';
  end if;

  perform 1 from public.sessions where id = p_id and user_id = owner for update;
  if not found then
    raise exception 'not found';
  end if;

  if mode = 'replace' then
    delete from public.messages
    where session_id = p_id and user_id = owner;
    next_seq := 0;
  else
    select coalesce(max(seq), -1) + 1 into next_seq
    from public.messages
    where session_id = p_id and user_id = owner;
    if next_seq + total > 1000 then
      raise exception 'session cannot exceed 1000 messages';
    end if;
  end if;

  for item in select value from jsonb_array_elements(p_messages)
  loop
    role := item ->> 'role';
    content := btrim(coalesce(item ->> 'content', ''));
    model := nullif(left(coalesce(item ->> 'model', ''), 80), '');
    if role not in ('system', 'user', 'assistant') or content = '' or char_length(content) > 100000 then
      raise exception 'invalid message';
    end if;
    insert into public.messages (session_id, user_id, role, content, model, seq)
    values (p_id, owner, role, content, model, next_seq);
    next_seq := next_seq + 1;
  end loop;

  update public.sessions
  set updated_at = now()
  where id = p_id and user_id = owner;

  select count(*)::int into total
  from public.messages
  where session_id = p_id and user_id = owner;
  return total;
end;
$$;

revoke all on function public.apply_session_write(uuid, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.apply_session_write(uuid, text, text, jsonb) to service_role;
