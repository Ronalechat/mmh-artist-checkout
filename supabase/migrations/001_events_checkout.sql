create extension if not exists pgcrypto;

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  wp_event_id text unique not null,
  title text not null,
  event_date text not null,
  event_time text not null,
  location text not null,
  capacity integer not null check (capacity >= 0),
  manual_booked_count integer not null default 0 check (manual_booked_count >= 0),
  status text not null default 'active' check (status in ('active', 'hidden', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete restrict,
  status text not null check (status in ('pending', 'paid', 'expired', 'failed', 'cancelled')),
  name text not null,
  email text not null,
  phone text not null,
  notes text,
  ticket_count integer not null check (ticket_count in (1, 2)),
  amount integer not null check (amount >= 0),
  currency text not null default 'aud',
  stripe_payment_intent text unique,
  reservation_expires_at timestamptz,
  buyer_email_sent_at timestamptz,
  owner_email_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.webhook_events (
  id text primary key,
  type text not null,
  payload jsonb,
  processed_at timestamptz not null default now()
);

alter table public.events enable row level security;
alter table public.bookings enable row level security;
alter table public.webhook_events enable row level security;

drop policy if exists "Public can read active events" on public.events;
create policy "Public can read active events"
  on public.events
  for select
  using (status = 'active');

create or replace function public.expire_stale_bookings(target_event_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.bookings
  set status = 'expired', updated_at = now()
  where bookings.event_id = target_event_id
    and bookings.status = 'pending'
    and bookings.reservation_expires_at < now();
end;
$$;

create or replace function public.get_event_status(target_wp_event_id text)
returns table (
  event_id uuid,
  wp_event_id text,
  capacity integer,
  manual_booked_count integer,
  paid_ticket_count integer,
  pending_ticket_count integer,
  available_count integer,
  status text,
  label text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  event_record public.events%rowtype;
begin
  select *
  into event_record
  from public.events
  where events.wp_event_id = target_wp_event_id
  limit 1;

  if event_record.id is null then
    raise exception 'Event not found';
  end if;

  perform public.expire_stale_bookings(event_record.id);

  return query
  with counts as (
    select
      coalesce(sum(ticket_count) filter (where bookings.status = 'paid'), 0)::integer as paid_count,
      coalesce(sum(ticket_count) filter (
        where bookings.status = 'pending'
          and bookings.reservation_expires_at >= now()
      ), 0)::integer as pending_count
    from public.bookings
    where bookings.event_id = event_record.id
  )
  select
    event_record.id,
    event_record.wp_event_id,
    event_record.capacity,
    event_record.manual_booked_count,
    counts.paid_count,
    counts.pending_count,
    greatest(event_record.capacity - event_record.manual_booked_count - counts.paid_count - counts.pending_count, 0),
    case
      when event_record.capacity - event_record.manual_booked_count - counts.paid_count - counts.pending_count <= 0 then 'sold_out'
      else 'available'
    end,
    concat(event_record.manual_booked_count + counts.paid_count, '/', event_record.capacity, ' seats taken')
  from counts;
end;
$$;

create or replace function public.reserve_booking(
  target_wp_event_id text,
  buyer_name text,
  buyer_email text,
  buyer_phone text,
  buyer_notes text,
  requested_ticket_count integer,
  requested_amount integer
)
returns table (
  booking_id uuid,
  event_id uuid,
  available_count integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  event_record public.events%rowtype;
  paid_count integer;
  pending_count integer;
  remaining_count integer;
  new_booking_id uuid;
begin
  if requested_ticket_count not in (1, 2) then
    raise exception 'Ticket count must be 1 or 2';
  end if;

  select *
  into event_record
  from public.events
  where events.wp_event_id = target_wp_event_id
  for update;

  if event_record.id is null then
    raise exception 'Event not found';
  end if;

  perform public.expire_stale_bookings(event_record.id);

  select
    coalesce(sum(ticket_count) filter (where status = 'paid'), 0)::integer,
    coalesce(sum(ticket_count) filter (
      where status = 'pending'
        and reservation_expires_at >= now()
    ), 0)::integer
  into paid_count, pending_count
  from public.bookings
  where bookings.event_id = event_record.id;

  remaining_count := event_record.capacity - event_record.manual_booked_count - paid_count - pending_count;

  if remaining_count < requested_ticket_count then
    raise exception 'Not enough seats remaining';
  end if;

  insert into public.bookings (
    event_id,
    status,
    name,
    email,
    phone,
    notes,
    ticket_count,
    amount,
    reservation_expires_at
  )
  values (
    event_record.id,
    'pending',
    buyer_name,
    buyer_email,
    buyer_phone,
    buyer_notes,
    requested_ticket_count,
    requested_amount,
    now() + interval '15 minutes'
  )
  returning id into new_booking_id;

  return query select new_booking_id, event_record.id, remaining_count - requested_ticket_count;
end;
$$;

create or replace function public.confirm_booking(
  target_booking_id uuid,
  target_payment_intent text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.bookings
  set
    status = 'paid',
    stripe_payment_intent = target_payment_intent,
    updated_at = now()
  where id = target_booking_id
    and status = 'pending';
end;
$$;

create or replace function public.release_booking(
  target_booking_id uuid,
  target_status text default 'failed'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if target_status not in ('expired', 'failed', 'cancelled') then
    raise exception 'Invalid release status';
  end if;

  update public.bookings
  set status = target_status, updated_at = now()
  where id = target_booking_id
    and status = 'pending';
end;
$$;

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
  'fantasy-life-drawing-2026-05-26',
  'Costumed Fantasy Life Drawing Workshop',
  '26 May 2026',
  '6:30pm',
  'MMH Artist',
  30,
  0
)
on conflict (wp_event_id) do nothing;
