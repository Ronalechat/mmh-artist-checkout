# MMH Events Test Coverage Plan

The goal is not to test every button. The goal is to catch failures that would cost money, oversell seats, send bad emails, or confuse Miles in WordPress.

## Highest Value Tests

### 1. Supabase Booking Functions

Test at SQL/RPC level:

- `reserve_booking` rejects missing name/email/phone.
- one-ticket booking reserves one seat.
- two-ticket booking reserves two seats.
- two concurrent reservations cannot exceed capacity.
- pending reservations count against capacity until expiry.
- expired reservations release capacity.
- paid, comped, and external bookings count against capacity.
- invalid coupon is rejected.
- expired coupon is rejected.
- event-specific coupon fails on the wrong event.
- global coupon works on multiple events.
- max-use coupon cannot be overused.
- full comp coupon creates a `comped` booking without Stripe.

Why this matters: this is the money/capacity core. UI tests cannot prove race safety.

### 2. Edge Function Contract Tests

Mock Stripe/Resend where possible and test:

- `create-payment-intent` returns `409` when Supabase rejects capacity.
- `create-payment-intent` releases booking if Stripe PaymentIntent creation fails.
- full comp booking sends confirmation without Stripe.
- webhook confirms booking on `payment_intent.succeeded`.
- webhook releases booking on failed/canceled payment.
- duplicate webhook events do not send duplicate emails.
- `resend-confirmation` fails clearly for missing booking ID.
- `scheduled-emails` only targets due events after configured local time.
- `scheduled-emails` includes `external` bookings.
- `scheduled-emails` does not resend when timestamp already exists.

Why this matters: these are black-box backend promises. If they break, the UI may look fine while operations silently fail.

### 3. WordPress Plugin Integration Tests

Use a disposable WordPress test install, not Miles' production site.

Test:

- plugin activates without PHP fatal errors.
- `/events/`, `/events/category/{slug}/`, and `/events/{slug}/` render.
- saving a published event upserts Supabase event data.
- draft events sync as non-active and do not book publicly.
- missing Supabase constants show admin sync errors, not white screens.
- admin REST routes reject non-admin users.
- admin REST routes accept admin nonce.
- external guest form requires name/email/phone/notes.
- failed external guest confirmation email is visible to admin somehow.
- coupon create/toggle calls Supabase correctly.

Why this matters: WordPress is the highest variability environment.

### 4. React UI Tests

Use Vitest + Testing Library for component behavior:

- event list filters upcoming events correctly.
- calendar disables past dates only.
- category route only shows events in the selected category.
- event cards navigate when clicked.
- event detail shows available seats only, not paid/pending counts.
- mobile layout order keeps booking before long description.
- checkout cannot advance without required attendee fields.
- coupon step shows discounted amount from backend response.
- full comp booking skips Stripe payment UI.

Why this matters: these catch regressions in the UX we argued over, especially route/category/calendar behavior.

### 5. Browser End-To-End Smoke Tests

Use Playwright against local Vite and later a WordPress staging URL:

- `/events/` loads with no console errors.
- category card/link opens `/events/category/.../`.
- event card opens detail page.
- direct event detail URL loads.
- back button returns to listing/category without double-click bug.
- gallery thumbnails switch image.
- lightbox opens/closes on desktop and mobile.
- checkout modal opens at 375px viewport.
- sold-out state disables booking.

Why this matters: routing, gallery, modal layering, and mobile layout often break outside unit tests.

### 6. Email Rendering Tests

Snapshot or parse generated email HTML:

- buyer confirmation includes event/date/time/location/ticket count/venue/cancellation policy.
- Miles notification includes buyer contact details and notes.
- reminder includes venue/access info.
- review request includes ClassBento or event review URL.
- user-provided notes are escaped and cannot inject HTML.

Why this matters: emails are customer-facing and hard to inspect once sent.

## Suggested Tooling

- Vitest for TypeScript utility/component tests.
- React Testing Library for form and routing behavior.
- Playwright for real browser route/gallery/modal checks.
- Supabase SQL test scripts for RPC behavior.
- Deno checks plus small function-level tests for Edge Functions.
- A disposable WordPress install for plugin integration.

## First Tests To Add

Start with these because they catch the most expensive failures:

1. SQL/RPC capacity and coupon tests.
2. `scheduled-emails` due-time targeting tests.
3. React route/calendar/category tests.
4. Playwright smoke test for `/events/ → category → detail → checkout modal`.
5. WordPress plugin activation and event sync test on a disposable install.

## Implemented Coverage

Run all current tests with:

```bash
npm test
```

Run the frontend/API tests only with:

```bash
npm run test:frontend
```

Run Supabase function-rule tests only with:

```bash
npm run test:functions
```

Current coverage includes:

- Checkout API contract tests for missing function config, event status URL generation, coupon/attendee payloads, and backend capacity errors.
- WordPress events API tests for category query generation, event slug encoding, and category failure handling.
- Calendar component tests that protect the earlier product decision: past days are disabled, future non-event days remain selectable, and month navigation calls the expected handlers.
- Payment step tests for missing Stripe config, comp/coupon bookings skipping Stripe, and backend reservation errors surfacing in the UI.
- Supabase scheduled-email timing tests for Sydney date rollover, month/year boundary date math, reminder send-time gating, review send-time gating, and per-event timezone behavior.

The Deno function test script uses `--no-lock` deliberately. Avoid running Deno with `--node-modules-dir=auto` in this repo, because it can create Deno-managed packages inside `node_modules` and confuse the React/Vitest dependency graph.

## Still Worth Adding

- SQL/RPC tests for atomic capacity, expiry, coupon limits, and comp/external bookings.
- Edge Function handler tests around Stripe webhook idempotency and booking release on Stripe failure.
- Disposable WordPress integration tests for plugin activation, event sync, admin nonce checks, and admin guest/coupon endpoints.
- Playwright smoke coverage for listing → category → detail → checkout on desktop and 375px mobile.
