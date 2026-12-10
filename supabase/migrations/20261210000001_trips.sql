-- Gourney: trips, members, days and stops (Planning page)
--
-- trips          one row per trip. Created only through create_trip(), which
--                also adds the creator as owner and creates one trip_days row
--                per day of the trip.
-- trip_members   who is on a trip and their role: owner, editor or viewer.
--                Exactly one owner per trip.
-- trip_days      per-day settings: the start time (time of the first row) and
--                the starting point (the first row's "Start at").
-- trip_stops     the rows of the Planning sheet. "Start at" is not stored: it is
--                the previous row's destination (or the day's starting point).
--                Times are worked out from the day's start time plus travel and
--                stay minutes; start_time_override lets a row start later.
--                cost is reserved for later (the Cost column is cut for now).
--
-- Access (row-level security):
--   members can read a trip, its members, days and stops;
--   owners and editors can change the name, cover, day settings and stops;
--   only the owner can manage members or delete the trip.
-- Member profiles (name, avatar) are read through trip_travelers(), so a
-- member's date of birth stays private.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.trips (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references public.profiles (id) on delete cascade,
  name        text not null
                constraint trip_name_length check (char_length(btrim(name)) between 1 and 60),
  destination text not null
                constraint trip_destination_length check (char_length(btrim(destination)) between 1 and 120),
  start_date  date not null,
  end_date    date not null,
  cover_url   text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint trip_dates_order check (end_date >= start_date),
  constraint trip_dates_length check (end_date - start_date < 30)
);

create index trips_owner_id_idx on public.trips (owner_id);

create table public.trip_members (
  trip_id    uuid not null references public.trips (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  role       text not null constraint trip_member_role check (role in ('owner', 'editor', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (trip_id, user_id)
);

create index trip_members_user_id_idx on public.trip_members (user_id);
-- One owner per trip.
create unique index trip_members_one_owner on public.trip_members (trip_id) where role = 'owner';

create table public.trip_days (
  trip_id     uuid not null references public.trips (id) on delete cascade,
  day_number  int  not null constraint trip_day_number check (day_number between 1 and 30),
  start_time  time not null default '09:00',
  start_place text
                constraint trip_day_start_place_length check (start_place is null or char_length(start_place) <= 120),
  primary key (trip_id, day_number)
);

create table public.trip_stops (
  id                  uuid primary key default gen_random_uuid(),
  trip_id             uuid not null,
  day_number          int  not null,
  position            double precision not null,
  destination         text not null default ''
                        constraint stop_destination_length check (char_length(destination) <= 120),
  travel_mode         text
                        constraint stop_travel_mode check (travel_mode in
                          ('car', 'taxi', 'motorcycle', 'mrt_bts', 'train', 'bus', 'boat', 'bicycle', 'walk', 'plane')),
  travel_minutes      int  constraint stop_travel_minutes check (travel_minutes between 0 and 1440),
  stay_minutes        int  constraint stop_stay_minutes check (stay_minutes between 0 and 1440),
  start_time_override time,
  note                text not null default ''
                        constraint stop_note_length check (char_length(note) <= 500),
  cost                numeric(10, 2) constraint stop_cost check (cost >= 0),
  created_by          uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  -- A stop must sit on one of the trip's days; deleting the trip removes it.
  foreign key (trip_id, day_number) references public.trip_days (trip_id, day_number) on delete cascade
);

create index trip_stops_day_idx on public.trip_stops (trip_id, day_number, position);

comment on column public.trip_stops.cost is 'Reserved: the Cost column is cut for now (decision P1).';

-- ---------------------------------------------------------------------------
-- updated_at
-- ---------------------------------------------------------------------------
create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger trips_touch before update on public.trips
  for each row execute function public.touch_updated_at();
create trigger trip_stops_touch before update on public.trip_stops
  for each row execute function public.touch_updated_at();

revoke all on function public.touch_updated_at() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Membership helpers (security definer so policies don't recurse)
-- ---------------------------------------------------------------------------
create function public.trip_role(trip uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select m.role from public.trip_members m
  where m.trip_id = trip and m.user_id = (select auth.uid());
$$;

create function public.is_trip_member(trip uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.trip_role(trip) is not null;
$$;

create function public.can_edit_trip(trip uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.trip_role(trip) in ('owner', 'editor'), false);
$$;

create function public.is_trip_owner(trip uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.trip_role(trip) = 'owner', false);
$$;

revoke all on function public.trip_role(uuid) from public, anon;
revoke all on function public.is_trip_member(uuid) from public, anon;
revoke all on function public.can_edit_trip(uuid) from public, anon;
revoke all on function public.is_trip_owner(uuid) from public, anon;
grant execute on function public.trip_role(uuid) to authenticated;
grant execute on function public.is_trip_member(uuid) to authenticated;
grant execute on function public.can_edit_trip(uuid) to authenticated;
grant execute on function public.is_trip_owner(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- create_trip: the only way to make a trip. Adds the caller as owner and one
-- day row per date; day 1 starts from start_place ("Start at" in Create trip).
-- ---------------------------------------------------------------------------
create function public.create_trip(
  trip_name   text,
  destination text,
  start_place text,
  start_date  date,
  end_date    date
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me      uuid := (select auth.uid());
  new_id  uuid;
  n_days  int;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles p where p.id = me) then
    raise exception 'profile missing' using errcode = '42501';
  end if;

  insert into public.trips (owner_id, name, destination, start_date, end_date)
  values (me, btrim(trip_name), btrim(destination), start_date, end_date)
  returning id into new_id;

  insert into public.trip_members (trip_id, user_id, role)
  values (new_id, me, 'owner');

  n_days := end_date - start_date + 1;
  insert into public.trip_days (trip_id, day_number, start_place)
  select new_id, d, case when d = 1 then nullif(btrim(coalesce(start_place, '')), '') end
  from generate_series(1, n_days) as d;

  return new_id;
end;
$$;

revoke all on function public.create_trip(text, text, text, date, date) from public, anon;
grant execute on function public.create_trip(text, text, text, date, date) to authenticated;

-- ---------------------------------------------------------------------------
-- trip_travelers: members of a trip with their public profile fields.
-- Only members of that trip get rows.
-- ---------------------------------------------------------------------------
create function public.trip_travelers(trip uuid)
returns table (user_id uuid, username text, display_name text, avatar_url text, role text)
language sql
stable
security definer
set search_path = ''
as $$
  select m.user_id, p.username::text, p.display_name, p.avatar_url, m.role
  from public.trip_members m
  join public.profiles p on p.id = m.user_id
  where m.trip_id = trip and public.is_trip_member(trip)
  order by (m.role = 'owner') desc, m.created_at;
$$;

revoke all on function public.trip_travelers(uuid) from public, anon;
grant execute on function public.trip_travelers(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Row-level security and grants
-- ---------------------------------------------------------------------------
alter table public.trips        enable row level security;
alter table public.trip_members enable row level security;
alter table public.trip_days    enable row level security;
alter table public.trip_stops   enable row level security;

revoke all on public.trips, public.trip_members, public.trip_days, public.trip_stops from anon, authenticated;

-- trips: read if member; edit name/cover if owner or editor; delete if owner.
-- Inserts only via create_trip().
grant select, delete on public.trips to authenticated;
grant update (name, cover_url) on public.trips to authenticated;

create policy "Members can read their trips"
  on public.trips for select to authenticated
  using (public.is_trip_member(id));

create policy "Owners and editors can edit a trip"
  on public.trips for update to authenticated
  using (public.can_edit_trip(id))
  with check (public.can_edit_trip(id));

create policy "Owners can delete a trip"
  on public.trips for delete to authenticated
  using (public.is_trip_owner(id));

-- trip_members: members see who else is on the trip; the owner adds, changes
-- and removes others (never themselves), and can't create a second owner.
grant select, insert, delete on public.trip_members to authenticated;
grant update (role) on public.trip_members to authenticated;

create policy "Members can see a trip's members"
  on public.trip_members for select to authenticated
  using (public.is_trip_member(trip_id));

create policy "Owners can add members"
  on public.trip_members for insert to authenticated
  with check (public.is_trip_owner(trip_id) and role in ('editor', 'viewer'));

create policy "Owners can change members' roles"
  on public.trip_members for update to authenticated
  using (public.is_trip_owner(trip_id) and user_id <> (select auth.uid()))
  with check (public.is_trip_owner(trip_id) and role in ('editor', 'viewer'));

create policy "Owners can remove members, members can leave"
  on public.trip_members for delete to authenticated
  using (
    (public.is_trip_owner(trip_id) and user_id <> (select auth.uid()))
    or (user_id = (select auth.uid()) and role <> 'owner')
  );

-- trip_days: read if member; owners and editors change start time and place.
grant select on public.trip_days to authenticated;
grant update (start_time, start_place) on public.trip_days to authenticated;

create policy "Members can read trip days"
  on public.trip_days for select to authenticated
  using (public.is_trip_member(trip_id));

create policy "Owners and editors can edit trip days"
  on public.trip_days for update to authenticated
  using (public.can_edit_trip(trip_id))
  with check (public.can_edit_trip(trip_id));

-- trip_stops: read if member; owners and editors add, edit, move and delete.
grant select, delete on public.trip_stops to authenticated;
-- created_by, timestamps and id are set by the database, not the client.
grant insert (trip_id, day_number, position, destination, travel_mode, travel_minutes,
              stay_minutes, start_time_override, note, cost)
  on public.trip_stops to authenticated;
grant update (day_number, position, destination, travel_mode, travel_minutes,
              stay_minutes, start_time_override, note, cost)
  on public.trip_stops to authenticated;

create policy "Members can read stops"
  on public.trip_stops for select to authenticated
  using (public.is_trip_member(trip_id));

create policy "Owners and editors can add stops"
  on public.trip_stops for insert to authenticated
  with check (public.can_edit_trip(trip_id));

create policy "Owners and editors can edit stops"
  on public.trip_stops for update to authenticated
  using (public.can_edit_trip(trip_id))
  with check (public.can_edit_trip(trip_id));

create policy "Owners and editors can delete stops"
  on public.trip_stops for delete to authenticated
  using (public.can_edit_trip(trip_id));
