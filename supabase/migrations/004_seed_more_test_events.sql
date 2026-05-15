insert into public.events (
  wp_event_id,
  title,
  event_date,
  event_time,
  location,
  capacity,
  manual_booked_count
)
values
  (
    'forest-creature-costume-drawing-2026-06-06',
    'Forest Creature Costume Drawing Night',
    '6 June 2026',
    '6:30pm',
    'MMH Artist',
    24,
    0
  ),
  (
    'botanical-ink-illustration-2026-06-13',
    'Botanical Ink Illustration Morning',
    '13 June 2026',
    '10:30am',
    'MMH Artist',
    16,
    0
  ),
  (
    'mythic-map-sketchbook-2026-06-20',
    'Mythic Map Sketchbook Workshop',
    '20 June 2026',
    '1:00pm',
    'MMH Artist',
    20,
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
