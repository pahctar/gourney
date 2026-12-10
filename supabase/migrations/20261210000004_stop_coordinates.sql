-- Map position of each stop's destination.
--
-- The Planning sheet now picks a stop's destination with the same picker as
-- the trip's starting point (search, current location, recent places, or a
-- pin on the map), so we keep its latitude/longitude next to the name.
-- Optional: a destination typed by hand has no position.

alter table public.trip_stops
  add column dest_lat double precision,
  add column dest_lon double precision,
  add constraint trip_stops_dest_lat_range check (dest_lat between -90 and 90),
  add constraint trip_stops_dest_lon_range check (dest_lon between -180 and 180),
  add constraint trip_stops_dest_point check ((dest_lat is null) = (dest_lon is null));

-- Owners and editors may set them (same rule as destination).
grant update (dest_lat, dest_lon) on public.trip_stops to authenticated;
