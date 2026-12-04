begin;

create table if not exists public.office_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  can_edit boolean not null default false
);

create table if not exists public.office_state (
  id integer primary key check (id = 1),
  data jsonb not null,
  version integer not null check (version > 0)
);

alter table public.office_members enable row level security;
alter table public.office_state enable row level security;

revoke all on public.office_members, public.office_state from public, anon, authenticated;
grant select on public.office_members, public.office_state to authenticated;

create policy "Members can see their own access"
  on public.office_members for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Members can see the office"
  on public.office_state for select to authenticated
  using (exists (select 1 from public.office_members where user_id = (select auth.uid())));

create or replace function public.save_office(expected_version integer, office_data jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  saved_version integer;
begin
  if not exists (select 1 from public.office_members where user_id = auth.uid() and can_edit) then
    raise exception 'This account does not have office editing access.' using errcode = '42501';
  end if;

  if expected_version is null or expected_version < 0
    or office_data is null or jsonb_typeof(office_data) is distinct from 'object'
    or jsonb_typeof(office_data->'design') is distinct from 'object'
    or jsonb_typeof(office_data->'defaultDesign') is distinct from 'object'
    or jsonb_typeof(office_data->'staff') is distinct from 'array'
    or octet_length(office_data::text) > 100000 then
    raise exception 'Invalid office data.' using errcode = '22023';
  end if;

  if expected_version = 0 then
    insert into public.office_state (id, data, version) values (1, office_data, 1)
      on conflict (id) do nothing returning version into saved_version;
  else
    update public.office_state set data = office_data, version = version + 1
      where id = 1 and version = expected_version returning version into saved_version;
  end if;

  return saved_version;
end;
$$;

revoke all on function public.save_office(integer, jsonb) from public, anon, authenticated;
grant execute on function public.save_office(integer, jsonb) to authenticated;

commit;
