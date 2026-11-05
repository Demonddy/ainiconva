-- Password sessions for users with a verified MFA factor must present aal2.
-- Service role (Edge Function) is unchanged. Personal access tokens stay a separate secret.

create or replace function private.aal_satisfied()
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  aal text := coalesce((select auth.jwt() ->> 'aal'), '');
begin
  if uid is null then
    return false;
  end if;
  if aal = 'aal2' then
    return true;
  end if;
  return not exists (
    select 1
    from auth.mfa_factors f
    where f.user_id = uid
      and f.status = 'verified'
  );
end;
$$;

revoke all on function private.aal_satisfied() from public, anon;
grant execute on function private.aal_satisfied() to authenticated, service_role;

create or replace function public.user_has_verified_mfa(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.mfa_factors f
    where f.user_id = p_user_id
      and f.status = 'verified'
  );
$$;

revoke all on function public.user_has_verified_mfa(uuid) from public, anon, authenticated;
grant execute on function public.user_has_verified_mfa(uuid) to service_role;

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
  if not private.aal_satisfied() then
    raise exception 'mfa_required';
  end if;
  if not private.is_app_admin(uid) then
    raise exception 'not authorized';
  end if;
  return uid;
end;
$$;

revoke all on function private.require_app_admin() from public, anon, authenticated;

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
  if uid is null or not private.aal_satisfied() then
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
  if not private.aal_satisfied() then
    raise exception 'mfa_required';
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

create or replace function public.decrypt_message_content(p_user_id uuid, p_content text)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_content is null then
    return null;
  end if;
  if auth.role() is distinct from 'service_role'
     and (select auth.uid()) is distinct from p_user_id then
    raise exception 'forbidden';
  end if;
  if auth.role() is distinct from 'service_role' and not private.aal_satisfied() then
    raise exception 'mfa_required';
  end if;
  if p_content not like 'enc:v1:%' then
    return p_content;
  end if;
  return extensions.pgp_sym_decrypt(
    decode(substr(p_content, 8), 'base64'),
    private.user_dek(p_user_id)
  );
end;
$$;

revoke all on function public.decrypt_message_content(uuid, text) from public, anon;
grant execute on function public.decrypt_message_content(uuid, text) to authenticated, service_role;

create or replace function public.session_share_secret(p_id uuid)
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
  select user_id, share_secret_hash, share_secret_enc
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
  set share_secret_hash = hashed, share_secret_enc = enc
  where id = p_id and user_id = owner;
  return secret;
end;
$$;

revoke all on function public.session_share_secret(uuid) from public, anon;
grant execute on function public.session_share_secret(uuid) to authenticated, service_role;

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
  if not private.aal_satisfied() then
    raise exception 'mfa_required';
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
  if not private.aal_satisfied() then
    raise exception 'mfa_required';
  end if;
  update public.access_tokens
  set revoked_at = now()
  where id = p_id and user_id = uid and revoked_at is null;
end;
$$;

revoke all on function public.revoke_access_token(uuid) from public;
grant execute on function public.revoke_access_token(uuid) to authenticated;

do $$
declare
  tbl text;
begin
  foreach tbl in array '{profiles,sessions,messages,keeps,access_tokens,session_files}'::text[]
  loop
    execute format('drop policy if exists mfa_satisfied on public.%I', tbl);
    execute format(
      'create policy mfa_satisfied on public.%I as restrictive for all to authenticated using (private.aal_satisfied()) with check (private.aal_satisfied())',
      tbl
    );
  end loop;
end $$;

drop policy if exists mfa_satisfied_session_files on storage.objects;
create policy mfa_satisfied_session_files
  on storage.objects
  as restrictive
  for all
  to authenticated
  using (bucket_id <> 'session-files' or private.aal_satisfied())
  with check (bucket_id <> 'session-files' or private.aal_satisfied());
