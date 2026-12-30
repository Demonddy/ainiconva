-- Separate write secret so a share link stays read-only.
-- Anyone with the write secret can read and update that one session.

alter table public.sessions
  add column if not exists write_secret_hash text,
  add column if not exists write_secret_enc text;

create or replace function public.session_write_secret(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  owner uuid;
  hashed text;
  enc text;
  secret text;
begin
  select user_id, write_secret_hash, write_secret_enc
    into owner, hashed, enc
  from public.sessions
  where id = p_id;
  if owner is null then
    raise exception 'not found';
  end if;
  if uid is null and auth.role() is distinct from 'service_role' then
    raise exception 'not authenticated';
  end if;
  if uid is not null and uid is distinct from owner then
    raise exception 'forbidden';
  end if;
  if auth.role() is distinct from 'service_role' and not private.aal_satisfied() then
    raise exception 'mfa_required';
  end if;
  if hashed is not null and enc is not null then
    return convert_from(extensions.pgp_sym_decrypt_bytea(decode(enc, 'base64'), private.user_dek(owner)), 'utf8');
  end if;
  secret := replace(replace(rtrim(encode(extensions.gen_random_bytes(24), 'base64'), '='), '+', '-'), '/', '_');
  hashed := encode(extensions.digest(convert_to(secret, 'utf8'), 'sha256'), 'hex');
  enc := encode(extensions.pgp_sym_encrypt_bytea(convert_to(secret, 'utf8'), private.user_dek(owner)), 'base64');
  update public.sessions
  set write_secret_hash = hashed, write_secret_enc = enc
  where id = p_id and user_id = owner;
  return secret;
end;
$$;

revoke all on function public.session_write_secret(uuid) from public, anon;
grant execute on function public.session_write_secret(uuid) to authenticated, service_role;

create or replace function private.verify_write_secret(p_id uuid, p_secret text)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  owner uuid;
  hashed text;
begin
  if p_secret is null or char_length(p_secret) < 16 then
    return null;
  end if;
  hashed := encode(extensions.digest(convert_to(p_secret, 'utf8'), 'sha256'), 'hex');
  select user_id into owner
  from public.sessions
  where id = p_id and write_secret_hash is not distinct from hashed;
  return owner;
end;
$$;

revoke all on function private.verify_write_secret(uuid, text) from public, anon, authenticated;
grant execute on function private.verify_write_secret(uuid, text) to service_role;

create or replace function public.verify_session_write(p_id uuid, p_secret text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select private.verify_write_secret(p_id, p_secret);
$$;

revoke all on function public.verify_session_write(uuid, text) from public, anon, authenticated;
grant execute on function public.verify_session_write(uuid, text) to service_role;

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
  set share_secret_hash = null,
      share_secret_enc = null,
      write_secret_hash = null,
      write_secret_enc = null
  where user_id = p_user_id
    and (share_secret_hash is not null or write_secret_hash is not null);
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke all on function private.revoke_user_shares(uuid) from public, anon, authenticated;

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
  set share_secret_hash = null,
      share_secret_enc = null,
      write_secret_hash = null,
      write_secret_enc = null
  where id = p_id
    and (share_secret_hash is not null or write_secret_hash is not null);
  get diagnostics updated = row_count;
  if updated = 0 then
    raise exception 'share link not found';
  end if;
  perform private.admin_audit_write(actor, 'revoke_share', 'session', p_id::text, '{}'::jsonb);
  return jsonb_build_object('ok', true);
end;
$$;
