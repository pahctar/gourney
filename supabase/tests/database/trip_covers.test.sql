-- RLS tests for the trip-covers storage bucket.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(7);

select is((select public from storage.buckets where id = 'trip-covers'), true, 'trip-covers bucket exists and is public');
select is((select file_size_limit from storage.buckets where id = 'trip-covers'), 5242880::bigint, 'covers are limited to 5 MB');

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'mild@example.com', '{"username":"mild"}'),
  ('33333333-3333-3333-3333-333333333333', 'kai@example.com',  '{"username":"kai"}'),
  ('44444444-4444-4444-4444-444444444444', 'zed@example.com',  '{"username":"zed"}');

create temporary table ids (k text primary key, v uuid);
grant all on ids to authenticated;

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
insert into ids values ('trip', public.create_trip('Trip', 'Bangkok', null, '2026-12-23', '2026-12-23'));
insert into public.trip_members (trip_id, user_id, role)
  select v, '33333333-3333-3333-3333-333333333333', 'viewer' from ids where k = 'trip';

select lives_ok(
  $$insert into storage.objects (bucket_id, name) select 'trip-covers', v || '/cover-1.jpg' from ids where k = 'trip'$$,
  'the owner can upload a cover into the trip''s folder');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('trip-covers', 'not-a-trip/cover.jpg')$$,
  '42501', null, 'a cover must go into a trip folder');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';
select throws_ok(
  $$insert into storage.objects (bucket_id, name) select 'trip-covers', v || '/cover-2.jpg' from ids where k = 'trip'$$,
  '42501', null, 'a viewer cannot upload a cover');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}';
select throws_ok(
  $$insert into storage.objects (bucket_id, name) select 'trip-covers', v || '/cover-3.jpg' from ids where k = 'trip'$$,
  '42501', null, 'a non-member cannot upload a cover');
delete from storage.objects where bucket_id = 'trip-covers';
reset role;
select is((select count(*)::int from storage.objects where bucket_id = 'trip-covers'), 1,
          'a non-member cannot delete a trip''s cover');

select * from finish();
rollback;
