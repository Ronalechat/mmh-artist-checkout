alter table public.events
  add column if not exists event_end_time text,
  add column if not exists reminder_send_time text not null default '10:00',
  add column if not exists review_send_time text not null default '20:30',
  add column if not exists email_timezone text not null default 'Australia/Sydney';

update public.events
set
  reminder_send_time = coalesce(nullif(reminder_send_time, ''), '10:00'),
  review_send_time = coalesce(nullif(review_send_time, ''), '20:30'),
  email_timezone = coalesce(nullif(email_timezone, ''), 'Australia/Sydney');
