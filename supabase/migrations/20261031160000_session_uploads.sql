-- Pending direct-to-storage uploads (signed upload URL, then verify size + sha256 on completion).

create table if not exists public.session_uploads (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  mime text not null,
  declared_size integer not null,
  storage_path text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  constraint session_uploads_name_len check (char_length(name) between 1 and 240),
  constraint session_uploads_mime_len check (char_length(mime) between 1 and 120),
  constraint session_uploads_size check (declared_size > 0 and declared_size <= 26214400),
  constraint session_uploads_path_len check (char_length(storage_path) between 10 and 512)
);

create index if not exists session_uploads_user_idx on public.session_uploads (user_id, expires_at);
create index if not exists session_uploads_session_idx on public.session_uploads (session_id);

-- Only the edge function (service role) touches pending uploads.
alter table public.session_uploads enable row level security;
revoke all on table public.session_uploads from anon, authenticated;
grant select, insert, update, delete on table public.session_uploads to service_role;

update storage.buckets
set allowed_mime_types = array[
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
  'application/pdf',
  'text/plain',
  'text/markdown',
  'text/html',
  'application/json',
  'text/csv',
  'application/zip',
  'application/octet-stream'
]
where id = 'session-files';
