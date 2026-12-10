-- Map positions for a trip's destination and each day's starting point.
--
-- Create trip now picks places from OpenStreetMap search (Photon) and a map,
-- so we keep the latitude/longitude next to the name. Both are optional:
-- a place typed by hand has no position. OpenStreetMap data may be stored
-- (ODbL, with attribution), unlike Google's.

alter table public.trips
  add column destination_lat double precision,
  add column destination_lon double precision,
  add constraint trips_destination_lat_range check (destination_lat between -90 and 90),
  add constraint trips_destination_lon_range check (destination_lon between -180 and 180),
  add constraint trips_destination_point check ((destination_lat is null) = (destination_lon is null));

alter table public.trip_days
  add column start_lat double precision,
  add column start_lon double precision,
  add constraint trip_days_start_lat_range check (start_lat between -90 and 90),
  add constraint trip_days_start_lon_range check (start_lon between -180 and 180),
  add constraint trip_days_start_point check ((start_lat is null) = (start_lon is null));

-- Editors may move a day's starting point (same rule as start_place).
grant update (start_lat, start_lon) on public.trip_days to authenticated;

-- create_trip gains four optional arguments. Drop the old 5-argument version
-- so there is only one function (calls with 5 arguments still work).
drop function public.create_trip(text, text, text, date, date);

create function public.create_trip(
  trip_name       text,
  destination     text,
  start_place     text,
  start_date      date,
  end_date        date,
  destination_lat double precision default null,
  destination_lon double precision default null,
  start_lat       double precision default null,
  start_lon       double precision default null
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
  place   text := nullif(btrim(coalesce(start_place, '')), '');
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles p where p.id = me) then
    raise exception 'profile missing' using errcode = '42501';
  end if;

  insert into public.trips (owner_id, name, destination, start_date, end_date, destination_lat, destination_lon)
  values (me, btrim(trip_name), btrim(destination), start_date, end_date, destination_lat, destination_lon)
  returning id into new_id;

  insert into public.trip_members (trip_id, user_id, role)
  values (new_id, me, 'owner');

  n_days := end_date - start_date + 1;
  insert into public.trip_days (trip_id, day_number, start_place, start_lat, start_lon)
  select new_id, d,
         case when d = 1 then place end,
         -- A position only makes sense with a name.
         case when d = 1 and place is not null then start_lat end,
         case when d = 1 and place is not null then start_lon end
  from generate_series(1, n_days) as d;

  return new_id;
end;
$$;

revoke all on function public.create_trip(text, text, text, date, date, double precision, double precision, double precision, double precision) from public, anon;
grant execute on function public.create_trip(text, text, text, date, date, double precision, double precision, double precision, double precision) to authenticated;
