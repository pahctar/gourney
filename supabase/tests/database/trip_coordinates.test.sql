-- Map positions on trips and trip_days (migration 20261210000003).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(12);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'mild@example.com', '{"username":"mild"}'),
  ('22222222-2222-2222-2222-222222222222', 'pop@example.com',  '{"username":"pop"}'),
  ('33333333-3333-3333-3333-333333333333', 'kai@example.com',  '{"username":"kai"}');

create temporary table ids (k text primary key, v uuid);
grant all on ids to authenticated;

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

-- With positions.
insert into ids values ('a', public.create_trip(
  'Bang Kachao', 'Bangkok, Thailand', 'Yaek Kor Por Aor', '2026-12-23', '2026-12-24',
  13.7563, 100.5018, 13.8255, 100.5612));
select is((select destination_lat from public.trips where id = (select v from ids where k = 'a')), 13.7563::float8, 'destination latitude is saved');
select is((select destination_lon from public.trips where id = (select v from ids where k = 'a')), 100.5018::float8, 'destination longitude is saved');
select is((select start_lat from public.trip_days where trip_id = (select v from ids where k = 'a') and day_number = 1), 13.8255::float8, 'day 1 start latitude is saved');
select is((select start_lon from public.trip_days where trip_id = (select v from ids where k = 'a') and day_number = 1), 100.5612::float8, 'day 1 start longitude is saved');
select is((select start_lat from public.trip_days where trip_id = (select v from ids where k = 'a') and day_number = 2), null, 'later days have no start position');

-- Without positions (old 5-argument call still works).
insert into ids values ('b', public.create_trip('Chiang Mai', 'Chiang Mai, Thailand', null, '2026-12-23', '2026-12-23'));
select is((select destination_lat from public.trips where id = (select v from ids where k = 'b')), null, 'positions are optional');

-- A position without a starting point name is dropped.
insert into ids values ('c', public.create_trip('Krabi', 'Krabi, Thailand', '  ', '2026-12-23', '2026-12-23', null, null, 8.1, 98.9));
select is((select start_lat from public.trip_days where trip_id = (select v from ids where k = 'c')), null, 'a start position needs a start place');

-- Bad positions are rejected.
select throws_ok(
  $$select public.create_trip('x', 'y', null, '2026-12-23', '2026-12-23', 95, 100)$$,
  '23514', null, 'latitude must be between -90 and 90');
select throws_ok(
  $$select public.create_trip('x', 'y', null, '2026-12-23', '2026-12-23', 13.7, null)$$,
  '23514', null, 'latitude and longitude come together');

-- Owner can move day 1's starting point.
update public.trip_days set start_place = 'Home', start_lat = 13.7, start_lon = 100.5
  where trip_id = (select v from ids where k = 'a') and day_number = 1;
select is((select start_lat from public.trip_days where trip_id = (select v from ids where k = 'a') and day_number = 1), 13.7::float8, 'editors can change the start position');

-- Nobody can change a trip's destination position directly.
select throws_ok(
  $$update public.trips set destination_lat = 1, destination_lon = 1$$,
  '42501', null, 'destination position is not editable directly');

-- Outsider cannot move it.
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';
update public.trip_days set start_lat = 1, start_lon = 1 where trip_id = (select v from ids where k = 'a');
reset role;
select is((select start_lat from public.trip_days where trip_id = (select v from ids where k = 'a') and day_number = 1), 13.7::float8, 'non-members cannot change a start position');

select * from finish();
rollback;
