insert into public.events (
  wp_event_id,
  title,
  event_date,
  event_time,
  location,
  capacity,
  manual_booked_count
)
values (
  'enchanted-character-sketching-2026-05-31',
  'Enchanted Character Sketching Afternoon',
  '31 May 2026',
  '2:00pm',
  'MMH Artist',
  18,
  0
)
on conflict (wp_event_id) do update
set
  title = excluded.title,
  event_date = excluded.event_date,
  event_time = excluded.event_time,
  location = excluded.location,
  capacity = excluded.capacity,
  updated_at = now();
