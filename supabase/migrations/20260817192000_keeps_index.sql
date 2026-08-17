create index if not exists keeps_session_id_idx on public.keeps (session_id);

comment on function public.create_access_token(text) is
  'Creates a one-time plaintext PAT for auth.uid() and stores only the hash in private schema.';
comment on function public.revoke_access_token(uuid) is
  'Revokes a PAT owned by auth.uid().';
