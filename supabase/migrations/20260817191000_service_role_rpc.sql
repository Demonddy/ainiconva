-- Service-role-only RPCs so Edge Functions can verify PATs without exposing private schema.

create or replace function public.verify_access_token(p_token text)
returns uuid
language sql
security definer
set search_path = ''
as $$
  select private.verify_access_token(p_token);
$$;

revoke all on function public.verify_access_token(text) from public, anon, authenticated;
grant execute on function public.verify_access_token(text) to service_role;

create or replace function public.hit_rate_limit(p_bucket text, p_limit integer, p_window_seconds integer)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select private.hit_rate_limit(p_bucket, p_limit, p_window_seconds);
$$;

revoke all on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;
