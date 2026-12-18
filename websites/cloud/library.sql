-- Run once in a new Supabase project's SQL Editor.
begin;
create table public.research_libraries (
  owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  revision uuid not null default gen_random_uuid(),
  library jsonb not null check (
    jsonb_typeof(library) = 'object'
    and library ?& array['subjects','topics','cards','edges','positions']
    and jsonb_typeof(library->'subjects') = 'array'
    and jsonb_typeof(library->'topics') = 'array'
    and jsonb_typeof(library->'cards') = 'array'
    and jsonb_typeof(library->'edges') = 'array'
    and jsonb_typeof(library->'positions') = 'object'
  )
);
alter table public.research_libraries enable row level security;
revoke all on public.research_libraries from public, anon, authenticated;
grant select, insert(library), update(library,revision) on public.research_libraries to authenticated;
create policy own_library on public.research_libraries for all to authenticated
  using ((select auth.uid()) = owner)
  with check ((select auth.uid()) = owner);
commit;
