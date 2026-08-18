-- Edge Function mcp-api uses the service role client. Table privileges were
-- limited to authenticated, which made every MCP action 403 after token verify.

grant select, insert, update, delete on table public.sessions to service_role;
grant select, insert, update, delete on table public.messages to service_role;
grant select, insert, update, delete on table public.keeps to service_role;
grant select on table public.session_list to service_role;

create or replace view public.session_list
with (security_invoker = true) as
select
  s.id,
  s.user_id,
  s.slug,
  s.title,
  s.source_platform,
  s.source_model,
  s.status,
  s.parent_id,
  s.summary,
  s.created_at,
  s.updated_at,
  (select count(*)::int from public.messages m where m.session_id = s.id) as message_count,
  exists (
    select 1 from public.keeps k
    where k.session_id = s.id and k.user_id = s.user_id
  ) as kept
from public.sessions s;

grant select on table public.session_list to authenticated, service_role;
revoke all on table public.session_list from anon;
