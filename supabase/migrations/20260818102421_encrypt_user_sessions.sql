-- Encrypt message bodies per user. Share URLs require a secret so UUID guessing
-- cannot read another user's session. Owner RLS is unchanged.

create table if not exists private.message_crypto (
  id integer primary key check (id = 1),
  master_key text not null
);

insert into private.message_crypto (id, master_key)
values (1, encode(extensions.gen_random_bytes(32), 'hex'))
on conflict (id) do nothing;

revoke all on table private.message_crypto from public, anon, authenticated;
grant select on table private.message_crypto to postgres, service_role;

create table if not exists private.user_data_keys (
  user_id uuid primary key references auth.users (id) on delete cascade,
  wrapped_dek bytea not null
);

revoke all on table private.user_data_keys from public, anon, authenticated;
grant select, insert, update on table private.user_data_keys to postgres, service_role;

create or replace function private.master_key()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select master_key from private.message_crypto where id = 1;
$$;

revoke all on function private.master_key() from public, anon, authenticated;

create or replace function private.user_dek(p_user_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  wrapped bytea;
  dek text;
  master text := private.master_key();
begin
  if p_user_id is null then
    raise exception 'user required';
  end if;
  select wrapped_dek into wrapped
  from private.user_data_keys
  where user_id = p_user_id;
  if wrapped is not null then
    return convert_from(extensions.pgp_sym_decrypt_bytea(wrapped, master), 'utf8');
  end if;
  dek := encode(extensions.gen_random_bytes(32), 'hex');
  insert into private.user_data_keys (user_id, wrapped_dek)
  values (p_user_id, extensions.pgp_sym_encrypt_bytea(convert_to(dek, 'utf8'), master))
  on conflict (user_id) do nothing;
  select wrapped_dek into wrapped
  from private.user_data_keys
  where user_id = p_user_id;
  return convert_from(extensions.pgp_sym_decrypt_bytea(wrapped, master), 'utf8');
end;
$$;

revoke all on function private.user_dek(uuid) from public, anon, authenticated;

create or replace function private.encrypt_content(p_user_id uuid, p_plain text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_plain is null or p_plain like 'enc:v1:%' then
    return p_plain;
  end if;
  return 'enc:v1:' || encode(
    extensions.pgp_sym_encrypt(p_plain, private.user_dek(p_user_id)),
    'base64'
  );
end;
$$;

revoke all on function private.encrypt_content(uuid, text) from public, anon, authenticated;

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

create or replace function private.messages_encrypt_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.content := private.encrypt_content(new.user_id, new.content);
  return new;
end;
$$;

drop trigger if exists messages_encrypt_content on public.messages;
create trigger messages_encrypt_content
  before insert or update of content, user_id on public.messages
  for each row execute function private.messages_encrypt_row();

create or replace function private.sessions_encrypt_summary()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.summary is not null then
    new.summary := private.encrypt_content(new.user_id, new.summary);
  end if;
  return new;
end;
$$;

drop trigger if exists sessions_encrypt_summary on public.sessions;
create trigger sessions_encrypt_summary
  before insert or update of summary, user_id on public.sessions
  for each row execute function private.sessions_encrypt_summary();

alter table public.messages drop constraint if exists messages_content_len;
alter table public.messages
  add constraint messages_content_len check (char_length(content) between 1 and 280000);

update public.messages
set content = private.encrypt_content(user_id, content)
where content not like 'enc:v1:%';

update public.sessions
set summary = private.encrypt_content(user_id, summary)
where summary is not null and summary not like 'enc:v1:%';

alter table public.sessions
  add column if not exists share_secret_hash text,
  add column if not exists share_secret_enc text;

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

create or replace function private.verify_share_secret(p_id uuid, p_secret text)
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
  where id = p_id and share_secret_hash is not distinct from hashed;
  return owner;
end;
$$;

revoke all on function private.verify_share_secret(uuid, text) from public, anon, authenticated;
grant execute on function private.verify_share_secret(uuid, text) to service_role;

create or replace function public.verify_session_share(p_id uuid, p_secret text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select private.verify_share_secret(p_id, p_secret);
$$;

revoke all on function public.verify_session_share(uuid, text) from public, anon, authenticated;
grant execute on function public.verify_session_share(uuid, text) to service_role;

create or replace view public.messages_decrypted
with (security_invoker = true) as
select
  m.id,
  m.session_id,
  m.user_id,
  m.role,
  public.decrypt_message_content(m.user_id, m.content) as content,
  m.model,
  m.seq,
  m.created_at
from public.messages m;

revoke all on table public.messages_decrypted from anon;
grant select on table public.messages_decrypted to authenticated, service_role;
