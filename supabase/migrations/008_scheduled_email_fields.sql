alter table public.events
  add column if not exists event_date_iso date,
  add column if not exists review_url text;

update public.events
set event_date_iso = '2026-05-26'
where wp_event_id = 'fantasy-life-drawing-2026-05-26'
  and event_date_iso is null;

update public.events
set event_date_iso = '2026-05-31'
where wp_event_id = 'enchanted-character-sketching-2026-05-31'
  and event_date_iso is null;

update public.events
set event_date_iso = '2026-06-06'
where wp_event_id = 'forest-creature-costume-drawing-2026-06-06'
  and event_date_iso is null;

update public.events
set event_date_iso = '2026-06-13'
where wp_event_id = 'botanical-ink-illustration-2026-06-13'
  and event_date_iso is null;

update public.events
set event_date_iso = '2026-06-20'
where wp_event_id = 'mythic-map-sketchbook-2026-06-20'
  and event_date_iso is null;
