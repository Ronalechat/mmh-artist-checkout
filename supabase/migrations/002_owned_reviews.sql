create table if not exists public.review_requests (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  email text not null,
  token text not null unique,
  status text not null default 'pending' check (status in ('pending', 'sent', 'submitted', 'expired')),
  send_after timestamptz not null,
  sent_at timestamptz,
  submitted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  review_request_id uuid references public.review_requests(id) on delete set null,
  event_id uuid not null references public.events(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete set null,
  reviewer_name text not null,
  reviewer_email text,
  rating integer not null check (rating between 1 and 5),
  quote text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'hidden')),
  source text not null default 'owned' check (source in ('owned', 'classbento', 'manual')),
  created_at timestamptz not null default now(),
  approved_at timestamptz
);

alter table public.review_requests enable row level security;
alter table public.reviews enable row level security;

drop policy if exists "Public can read approved reviews" on public.reviews;
create policy "Public can read approved reviews"
  on public.reviews
  for select
  using (status = 'approved');
