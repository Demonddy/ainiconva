-- Longer message text plus private per-user session file storage.

alter table public.messages drop constraint if exists messages_content_len;
alter table public.messages
  add constraint messages_content_len check (char_length(content) <= 2000000);

create table if not exists public.session_files (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  message_seq integer,
  name text not null,
  mime text not null,
  byte_size integer not null,
  storage_path text not null unique,
  created_at timestamptz not null default now(),
  constraint session_files_name_len check (char_length(name) between 1 and 240),
  constraint session_files_mime_len check (char_length(mime) between 1 and 120),
  constraint session_files_size check (byte_size > 0 and byte_size <= 26214400),
  constraint session_files_path_len check (char_length(storage_path) between 10 and 512)
);

create index if not exists session_files_session_idx on public.session_files (session_id, created_at);
create index if not exists session_files_user_idx on public.session_files (user_id);

alter table public.session_files enable row level security;

drop policy if exists "session_files_select_own" on public.session_files;
create policy "session_files_select_own"
  on public.session_files for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "session_files_insert_own" on public.session_files;
create policy "session_files_insert_own"
  on public.session_files for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.sessions s
      where s.id = session_id and s.user_id = (select auth.uid())
    )
  );

drop policy if exists "session_files_delete_own" on public.session_files;
create policy "session_files_delete_own"
  on public.session_files for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on table public.session_files from anon;
grant select, insert, delete on table public.session_files to authenticated;
grant select, insert, update, delete on table public.session_files to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'session-files',
  'session-files',
  false,
  26214400,
  array[
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/gif',
    'image/heic',
    'image/heif',
    'application/pdf',
    'text/plain',
    'text/markdown',
    'application/json',
    'text/csv',
    'application/zip',
    'application/octet-stream'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "session_files_storage_select" on storage.objects;
create policy "session_files_storage_select"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'session-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "session_files_storage_insert" on storage.objects;
create policy "session_files_storage_insert"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'session-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "session_files_storage_update" on storage.objects;
create policy "session_files_storage_update"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'session-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'session-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "session_files_storage_delete" on storage.objects;
create policy "session_files_storage_delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'session-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
