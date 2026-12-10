-- Gourney: trip cover photos
-- Public bucket "trip-covers". Files live under <trip id>/..., and only that
-- trip's owner and editors can add, replace or delete them.
-- Public read: a cover is viewable by anyone who has its URL (same as avatars).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('trip-covers', 'trip-covers', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- The folder must be a trip id the caller can edit. The regex check keeps a
-- non-uuid folder name from raising a cast error.
create function public.can_edit_trip_folder(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (storage.foldername(object_name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.can_edit_trip(((storage.foldername(object_name))[1])::uuid),
    false);
$$;

revoke all on function public.can_edit_trip_folder(text) from public, anon;
grant execute on function public.can_edit_trip_folder(text) to authenticated;

create policy "Trip editors can read cover files"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'trip-covers' and public.can_edit_trip_folder(name));

create policy "Trip editors can upload covers"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'trip-covers' and public.can_edit_trip_folder(name));

create policy "Trip editors can replace covers"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'trip-covers' and public.can_edit_trip_folder(name))
  with check (bucket_id = 'trip-covers' and public.can_edit_trip_folder(name));

create policy "Trip editors can delete covers"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'trip-covers' and public.can_edit_trip_folder(name));
