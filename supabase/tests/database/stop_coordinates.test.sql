-- Map positions on trip_stops (migration 20261210000004).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(7);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'mild@example.com', '{"username":"mild"}'),
  ('22222222-2222-2222-2222-222222222222', 'pop@example.com',  '{"username":"pop"}');

create temporary table ids (k text primary key, v uuid);
grant all on ids to authenticated;

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

insert into ids values ('trip', public.create_trip('Bang Kachao', 'Bangkok, Thailand', null, '2026-12-23', '2026-12-23'));
with s as (
  insert into public.trip_stops (trip_id, day_number, position, destination)
  values ((select v from ids where k = 'trip'), 1, 1, 'MRT Lat Phrao') returning id)
insert into ids select 'stop', id from s;

select is((select dest_lat from public.trip_stops where id = (select v from ids where k = 'stop')), null, 'a new stop has no position');

select lives_ok(
  $$update public.trip_stops set dest_lat = 13.8064, dest_lon = 100.5733 where id = (select v from ids where k = 'stop')$$,
  'the owner can set a stop position');
select is((select dest_lon from public.trip_stops where id = (select v from ids where k = 'stop')), 100.5733::float8, 'the position is saved');

select throws_ok(
  $$update public.trip_stops set dest_lat = 13.8, dest_lon = null where id = (select v from ids where k = 'stop')$$,
  '23514', null, 'latitude and longitude are set together');
select throws_ok(
  $$update public.trip_stops set dest_lat = 95, dest_lon = 100 where id = (select v from ids where k = 'stop')$$,
  '23514', null, 'latitude must be between -90 and 90');
select throws_ok(
  $$update public.trip_stops set dest_lat = 10, dest_lon = 200 where id = (select v from ids where k = 'stop')$$,
  '23514', null, 'longitude must be between -180 and 180');

-- Someone who isn't on the trip can't move it.
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';
update public.trip_stops set dest_lat = 1, dest_lon = 1 where id = (select v from ids where k = 'stop');
reset role;
select is((select dest_lat from public.trip_stops where id = (select v from ids where k = 'stop')), 13.8064::float8, 'a non-member cannot move a stop');

select * from finish();
rollback;
