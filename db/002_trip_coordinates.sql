alter table public.trips
  add column if not exists origin_lat double precision,
  add column if not exists origin_lng double precision,
  add column if not exists dest_lat double precision,
  add column if not exists dest_lng double precision;

alter table public.trips drop constraint if exists trips_coords_check;
alter table public.trips add constraint trips_coords_check check (
  (origin_lat is null or origin_lat between -90 and 90) and
  (dest_lat is null or dest_lat between -90 and 90) and
  (origin_lng is null or origin_lng between -180 and 180) and
  (dest_lng is null or dest_lng between -180 and 180)
);

grant update (origin_lat, origin_lng, dest_lat, dest_lng) on public.trips to authenticated;