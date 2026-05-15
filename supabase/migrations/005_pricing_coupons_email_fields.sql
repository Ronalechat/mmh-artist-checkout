create extension if not exists pgcrypto;

alter table public.events
  add column if not exists wp_post_id integer,
  add column if not exists wp_slug text,
  add column if not exists synced_at timestamptz,
  add column if not exists ticket_single integer not null default 3500 check (ticket_single >= 0),
  add column if not exists ticket_double integer not null default 6000 check (ticket_double >= 0),
  add column if not exists currency text not null default 'aud';

create unique index if not exists events_wp_post_id_unique
  on public.events (wp_post_id)
  where wp_post_id is not null;

create unique index if not exists events_wp_slug_unique
  on public.events (wp_slug)
  where wp_slug is not null;

alter table public.events
  drop constraint if exists events_status_check;

alter table public.events
  add constraint events_status_check
  check (status in ('active', 'hidden', 'cancelled', 'draft'));

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  discount_type text not null check (discount_type in ('percent', 'fixed', 'comp')),
  discount_value integer not null default 0 check (discount_value >= 0),
  event_id uuid references public.events(id) on delete cascade,
  max_uses integer check (max_uses is null or max_uses > 0),
  expires_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.coupons enable row level security;

alter table public.bookings
  add column if not exists source text not null default 'checkout',
  add column if not exists original_amount integer,
  add column if not exists discount_amount integer not null default 0 check (discount_amount >= 0),
  add column if not exists coupon_id uuid references public.coupons(id) on delete set null,
  add column if not exists coupon_code text,
  add column if not exists confirmation_email_sent_at timestamptz,
  add column if not exists reminder_email_sent_at timestamptz,
  add column if not exists review_email_sent_at timestamptz,
  add column if not exists email_error text;

update public.bookings
set original_amount = amount
where original_amount is null;

alter table public.bookings
  alter column original_amount set not null;

alter table public.bookings
  drop constraint if exists bookings_status_check;

alter table public.bookings
  add constraint bookings_status_check
  check (status in ('pending', 'paid', 'expired', 'failed', 'cancelled', 'comped', 'external'));

alter table public.bookings
  drop constraint if exists bookings_source_check;

alter table public.bookings
  add constraint bookings_source_check
  check (source in ('checkout', 'coupon', 'external', 'manual'));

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
      coalesce(sum(ticket_count) filter (where bookings.status in ('paid', 'comped', 'external')), 0)::integer as booked_count,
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
    counts.booked_count,
    counts.pending_count,
    greatest(event_record.capacity - event_record.manual_booked_count - counts.booked_count - counts.pending_count, 0),
    case
      when event_record.capacity - event_record.manual_booked_count - counts.booked_count - counts.pending_count <= 0 then 'sold_out'
      else 'available'
    end,
    concat(greatest(event_record.capacity - event_record.manual_booked_count - counts.booked_count - counts.pending_count, 0), ' seats available')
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
  requested_coupon_code text default null
)
returns table (
  booking_id uuid,
  event_id uuid,
  available_count integer,
  original_amount integer,
  discount_amount integer,
  amount integer,
  currency text,
  coupon_code text,
  payment_required boolean,
  booking_status text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  event_record public.events%rowtype;
  coupon_record public.coupons%rowtype;
  paid_count integer;
  pending_count integer;
  remaining_count integer;
  normalized_coupon_code text;
  coupon_usage_count integer;
  new_booking_id uuid;
  calculated_original_amount integer;
  calculated_discount_amount integer := 0;
  calculated_amount integer;
  next_status text := 'pending';
  next_source text := 'checkout';
  next_reservation_expires_at timestamptz := now() + interval '15 minutes';
begin
  if requested_ticket_count not in (1, 2) then
    raise exception 'Ticket count must be 1 or 2';
  end if;

  if length(trim(coalesce(buyer_name, ''))) = 0
    or length(trim(coalesce(buyer_email, ''))) = 0
    or length(trim(coalesce(buyer_phone, ''))) = 0 then
    raise exception 'Missing required attendee details';
  end if;

  select *
  into event_record
  from public.events
  where events.wp_event_id = target_wp_event_id
  for update;

  if event_record.id is null then
    raise exception 'Event not found';
  end if;

  if event_record.status <> 'active' then
    raise exception 'Event is not available for booking';
  end if;

  perform public.expire_stale_bookings(event_record.id);

  calculated_original_amount := case
    when requested_ticket_count = 1 then event_record.ticket_single
    else event_record.ticket_double
  end;

  normalized_coupon_code := nullif(upper(trim(coalesce(requested_coupon_code, ''))), '');

  if normalized_coupon_code is not null then
    select *
    into coupon_record
    from public.coupons
    where upper(coupons.code) = normalized_coupon_code
      and coupons.active = true
    for update;

    if coupon_record.id is null then
      raise exception 'Coupon code is not valid';
    end if;

    if coupon_record.expires_at is not null and coupon_record.expires_at < now() then
      raise exception 'Coupon code has expired';
    end if;

    if coupon_record.event_id is not null and coupon_record.event_id <> event_record.id then
      raise exception 'Coupon code is not valid for this event';
    end if;

    if coupon_record.max_uses is not null then
      select count(*)
      into coupon_usage_count
      from public.bookings
      where bookings.coupon_id = coupon_record.id
        and (
          bookings.status in ('paid', 'comped')
          or (
            bookings.status = 'pending'
            and bookings.reservation_expires_at >= now()
          )
        );

      if coupon_usage_count >= coupon_record.max_uses then
        raise exception 'Coupon code has reached its usage limit';
      end if;
    end if;

    calculated_discount_amount := case coupon_record.discount_type
      when 'comp' then calculated_original_amount
      when 'fixed' then least(coupon_record.discount_value, calculated_original_amount)
      when 'percent' then least(floor(calculated_original_amount * coupon_record.discount_value / 100.0)::integer, calculated_original_amount)
      else 0
    end;

    next_source := 'coupon';
  end if;

  calculated_amount := greatest(calculated_original_amount - calculated_discount_amount, 0);

  select
    coalesce(sum(ticket_count) filter (where status in ('paid', 'comped', 'external')), 0)::integer,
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

  if calculated_amount = 0 then
    next_status := 'comped';
    next_reservation_expires_at := null;
  end if;

  insert into public.bookings (
    event_id,
    status,
    source,
    name,
    email,
    phone,
    notes,
    ticket_count,
    original_amount,
    discount_amount,
    amount,
    currency,
    coupon_id,
    coupon_code,
    reservation_expires_at
  )
  values (
    event_record.id,
    next_status,
    next_source,
    buyer_name,
    buyer_email,
    buyer_phone,
    buyer_notes,
    requested_ticket_count,
    calculated_original_amount,
    calculated_discount_amount,
    calculated_amount,
    event_record.currency,
    coupon_record.id,
    normalized_coupon_code,
    next_reservation_expires_at
  )
  returning id into new_booking_id;

  return query select
    new_booking_id,
    event_record.id,
    remaining_count - requested_ticket_count,
    calculated_original_amount,
    calculated_discount_amount,
    calculated_amount,
    event_record.currency,
    normalized_coupon_code,
    calculated_amount > 0,
    next_status;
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
