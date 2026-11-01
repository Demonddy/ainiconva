-- One-time token so the Cloudflare Worker can proxy PUTs without exposing a supabase.co URL.

alter table public.session_uploads
  add column if not exists token_hash text;

alter table public.session_uploads
  drop constraint if exists session_uploads_token_hash_len;

alter table public.session_uploads
  add constraint session_uploads_token_hash_len
  check (token_hash is null or char_length(token_hash) = 64);
