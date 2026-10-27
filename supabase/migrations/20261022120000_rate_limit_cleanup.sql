-- Rate-limit buckets are keyed by IP and token prefix, so rotating either created rows
-- that were never removed. Prune stale buckets opportunistically (~1% of calls).

create index if not exists api_rate_limits_window_idx on private.api_rate_limits (window_start);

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
  if random() < 0.01 then
    delete from private.api_rate_limits
    where window_start < now() - interval '1 day';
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
