create table public.ritmo (
  user_id uuid primary key references auth.users on delete cascade,
  payload jsonb not null check (jsonb_typeof(payload->'h') = 'array' and jsonb_typeof(payload->'t') = 'array'),
  revision integer not null default 1
);
alter table public.ritmo enable row level security;
revoke all on public.ritmo from anon, authenticated;
grant select,insert,update on public.ritmo to authenticated;
create policy own_ritmo on public.ritmo for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
