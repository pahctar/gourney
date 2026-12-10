-- RLS and behaviour tests for trips, trip_members, trip_days and trip_stops.
-- Run with:  npm run test:db   (or: supabase test db)
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(37);

-- Mild (owner), Pop (editor), Kai (viewer), Zed (not on the trip).
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'mild@example.com', '{"username":"mild"}'),
  ('22222222-2222-2222-2222-222222222222', 'pop@example.com',  '{"username":"pop"}'),
  ('33333333-3333-3333-3333-333333333333', 'kai@example.com',  '{"username":"kai"}'),
  ('44444444-4444-4444-4444-444444444444', 'zed@example.com',  '{"username":"zed"}');
update public.profiles set display_name = initcap(username::text), date_of_birth = '2000-01-01';

create temporary table ids (k text primary key, v uuid);
grant all on ids to authenticated;

-- Signed out ---------------------------------------------------------------------
set local role anon;
select throws_ok(
  $$select public.create_trip('x', 'y', null, current_date, current_date)$$,
  '42501', null, 'signed-out visitors cannot create trips');
select throws_ok($$select count(*) from public.trips$$, '42501', null, 'signed-out visitors cannot read trips');
reset role;

-- Mild creates a trip -----------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

insert into ids values ('trip', public.create_trip('  Bang Kachao day trip ', 'Samut Prakarn, Thailand', 'Home', '2026-12-23', '2026-12-24'));
select is((select name from public.trips), 'Bang Kachao day trip', 'create_trip trims and saves the name');
select is((select owner_id from public.trips), '11111111-1111-1111-1111-111111111111'::uuid, 'the creator owns the trip');
select is((select role from public.trip_members), 'owner', 'the creator is added as owner');
select is((select count(*)::int from public.trip_days), 2, 'one day row per date');
select is((select start_place from public.trip_days where day_number = 1), 'Home', 'day 1 starts from the starting point');
select is((select start_place from public.trip_days where day_number = 2), null, 'later days have no starting point yet');
select is((select start_time from public.trip_days where day_number = 1), '09:00'::time, 'days start at 09:00 by default');

select throws_ok(
  $$select public.create_trip('x', 'y', null, '2026-12-24', '2026-12-23')$$,
  '23514', null, 'the last day cannot be before the first day');
select throws_ok(
  $$select public.create_trip('x', 'y', null, '2026-01-01', '2026-02-15')$$,
  '23514', null, 'trips are at most 30 days');
select throws_ok(
  $$select public.create_trip('   ', 'y', null, '2026-01-01', '2026-01-01')$$,
  '23514', null, 'the trip name is required');
select throws_ok(
  $$insert into public.trips (owner_id, name, destination, start_date, end_date)
    values ('11111111-1111-1111-1111-111111111111', 'x', 'y', current_date, current_date)$$,
  '42501', null, 'trips can only be created through create_trip');

-- Owner adds an editor and a viewer.
select lives_ok(
  $$insert into public.trip_members (trip_id, user_id, role)
    select v, '22222222-2222-2222-2222-222222222222', 'editor' from ids where k = 'trip'$$,
  'the owner can add an editor');
select lives_ok(
  $$insert into public.trip_members (trip_id, user_id, role)
    select v, '33333333-3333-3333-3333-333333333333', 'viewer' from ids where k = 'trip'$$,
  'the owner can add a viewer');
select throws_ok(
  $$insert into public.trip_members (trip_id, user_id, role)
    select v, '44444444-4444-4444-4444-444444444444', 'owner' from ids where k = 'trip'$$,
  '42501', null, 'the owner cannot add a second owner');

-- Stops.
select lives_ok(
  $$insert into public.trip_stops (trip_id, day_number, position, destination, travel_mode, travel_minutes, stay_minutes)
    select v, 1, 1, 'mrt ladprao', 'car', 55, 15 from ids where k = 'trip'$$,
  'the owner can add a stop');
select throws_ok(
  $$insert into public.trip_stops (trip_id, day_number, position) select v, 3, 1 from ids where k = 'trip'$$,
  '23503', null, 'a stop must be on one of the trip''s days');
select throws_ok(
  $$insert into public.trip_stops (trip_id, day_number, position, travel_mode) select v, 1, 2, 'rocket' from ids where k = 'trip'$$,
  '23514', null, 'travel mode must be one of the listed modes');
select is((select created_by from public.trip_stops), '11111111-1111-1111-1111-111111111111'::uuid,
          'a stop records who added it');

select is((select count(*)::int from public.trip_travelers((select v from ids where k = 'trip'))), 3,
          'trip_travelers lists every member');
select is((select display_name from public.trip_travelers((select v from ids where k = 'trip')) limit 1), 'Mild',
          'trip_travelers lists the owner first');
reset role;

-- Pop (editor) -------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';
select is((select count(*)::int from public.trips), 1, 'an editor can read the trip');
select lives_ok($$update public.trips set name = 'Bang Kachao trip'$$, 'an editor can rename the trip');
select lives_ok($$update public.trip_days set start_time = '08:30' where day_number = 1$$, 'an editor can change a day''s start time');
select lives_ok($$update public.trip_stops set stay_minutes = 20$$, 'an editor can edit a stop');
select throws_ok($$update public.trips set owner_id = '22222222-2222-2222-2222-222222222222'$$,
  '42501', null, 'nobody can change a trip''s owner');
delete from public.trips;
delete from public.trip_members where user_id = '33333333-3333-3333-3333-333333333333';
reset role;
select is((select count(*)::int from public.trips), 1, 'an editor cannot delete the trip');
select is((select count(*)::int from public.trip_members), 3, 'an editor cannot remove other members');

-- Kai (viewer) -------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';
select is((select count(*)::int from public.trip_stops), 1, 'a viewer can read the stops');
update public.trips set name = 'hacked';
update public.trip_stops set note = 'hacked';
update public.trip_days set start_time = '23:00';
delete from public.trip_stops;
select throws_ok(
  $$insert into public.trip_stops (trip_id, day_number, position) select v, 1, 5 from ids where k = 'trip'$$,
  '42501', null, 'a viewer cannot add stops');
reset role;
select ok((select name from public.trips) <> 'hacked'
          and (select note from public.trip_stops) <> 'hacked'
          and (select start_time from public.trip_days where day_number = 1) = '08:30'
          and (select count(*) from public.trip_stops) = 1,
          'a viewer cannot change or delete anything');

-- Zed (not a member) -------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}';
select is((select count(*)::int from public.trips) + (select count(*)::int from public.trip_stops)
          + (select count(*)::int from public.trip_days) + (select count(*)::int from public.trip_members), 0,
          'non-members see nothing of the trip');
select is((select count(*)::int from public.trip_travelers((select v from ids where k = 'trip'))), 0,
          'non-members get no travelers');
select is((select count(*)::int from public.profiles), 1,
          'being on no shared trip does not expose other profiles');
reset role;

-- Mild deletes the trip ----------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
select lives_ok($$delete from public.trips$$, 'the owner can delete the trip');
reset role;
select is((select count(*)::int from public.trip_stops) + (select count(*)::int from public.trip_days)
          + (select count(*)::int from public.trip_members), 0,
          'deleting a trip removes its days, stops and members');

select * from finish();
rollback;
