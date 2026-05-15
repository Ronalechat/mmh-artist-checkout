create or replace function public.add_external_booking(
  target_wp_event_id text,
  guest_name text,
  guest_email text default '',
  guest_phone text default '',
  guest_notes text default '',
  requested_ticket_count integer default 1
)
returns table (
  booking_id uuid,
  event_id uuid,
  available_count integer,
  status text,
  source text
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
  if requested_ticket_count < 1 or requested_ticket_count > 2 then
    raise exception 'External guest ticket count must be 1 or 2';
  end if;

  if length(trim(coalesce(guest_name, ''))) = 0 then
    raise exception 'Guest name is required';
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
    raise exception 'Event is not available for guest additions';
  end if;

  perform public.expire_stale_bookings(event_record.id);

  select
    coalesce(sum(ticket_count) filter (where bookings.status in ('paid', 'comped', 'external')), 0)::integer,
    coalesce(sum(ticket_count) filter (
      where bookings.status = 'pending'
        and bookings.reservation_expires_at >= now()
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
    source,
    name,
    email,
    phone,
    notes,
    ticket_count,
    original_amount,
    discount_amount,
    amount,
    currency
  )
  values (
    event_record.id,
    'external',
    'external',
    guest_name,
    coalesce(guest_email, ''),
    coalesce(guest_phone, ''),
    nullif(guest_notes, ''),
    requested_ticket_count,
    0,
    0,
    0,
    event_record.currency
  )
  returning id into new_booking_id;

  return query select
    new_booking_id,
    event_record.id,
    remaining_count - requested_ticket_count,
    'external'::text,
    'external'::text;
end;
$$;
