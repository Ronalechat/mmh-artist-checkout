alter table public.events
  add column if not exists overview text,
  add column if not exists venue_info text,
  add column if not exists accessibility text,
  add column if not exists cancellation_policy text,
  add column if not exists wp_event_url text;
