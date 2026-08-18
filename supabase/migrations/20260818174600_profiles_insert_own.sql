-- Allow an authenticated user to create their own profile row if the signup trigger missed it.

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);

grant insert on table public.profiles to authenticated;
