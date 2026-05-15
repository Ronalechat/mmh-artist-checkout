# MMH Events Checkout Setup

This project builds a standalone WordPress plugin for MMH Artist event booking. It does not depend on WooCommerce.

## Current Public Supabase Values

```text
VITE_SUPABASE_URL=https://boalhqbuwrcnkugmftfz.supabase.co
VITE_SUPABASE_FUNCTIONS_BASE_URL=https://boalhqbuwrcnkugmftfz.supabase.co/functions/v1
```

The Supabase anon key is stored locally in `.env.local`. Do not put service-role, Stripe secret, webhook, or Resend keys in browser code.

## Values Still Needed

Ask Miles or create these accounts before end-to-end testing:

```text
Resend DNS records added for mmhartist.com
Live Stripe publishable key
Live Stripe secret key
Live Stripe webhook signing secret
```

Test-mode Supabase, Stripe, and Resend values have been captured locally. Secret-bearing local env files are ignored by git.

## Supabase Setup

1. Open the Supabase project.
2. Run the migration files in order in the SQL editor or via Supabase CLI:
   - `supabase/migrations/001_events_checkout.sql`
   - `supabase/migrations/002_owned_reviews.sql`
   - `supabase/migrations/003_seed_second_test_event.sql`
   - `supabase/migrations/004_seed_more_test_events.sql`
   - `supabase/migrations/005_pricing_coupons_email_fields.sql`
   - `supabase/migrations/006_external_guest_admin.sql`
   - `supabase/migrations/007_event_email_content.sql`
   - `supabase/migrations/008_scheduled_email_fields.sql`
3. Deploy these Edge Functions:
   - `event-status`
   - `create-payment-intent`
   - `webhook`
   - `resend-confirmation`
   - `scheduled-emails`
4. Set Edge Function secrets. You can copy the local values from `.env.functions.local`:

```text
MMH_SUPABASE_URL
MMH_SUPABASE_SERVICE_ROLE_KEY
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET
RESEND_API_KEY
RESEND_FROM
RESEND_TO_MILES
```

## Stripe Setup

1. Start in Stripe test mode.
2. Copy the publishable key into `.env.local` and WordPress config as `MMH_STRIPE_PUBLISHABLE_KEY`.
3. Copy the secret key into Supabase Edge Function secrets as `STRIPE_SECRET_KEY`.
4. After deploying the Supabase webhook function, create a Stripe webhook endpoint pointing to:

```text
https://boalhqbuwrcnkugmftfz.supabase.co/functions/v1/webhook
```

5. Subscribe to:
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
   - `payment_intent.canceled`
6. Copy the webhook signing secret into Supabase as `STRIPE_WEBHOOK_SECRET`.

## Resend Setup

1. Create or open the Resend account.
2. Verify the sender domain or sender email.
3. Add these Supabase Edge Function secrets:

```text
RESEND_API_KEY
RESEND_FROM=bookings@mmhartist.com
RESEND_TO_MILES=miles@example.com
```

## WordPress Setup

Add these constants in `wp-config.php` or another server-only WordPress config location before testing event sync:

```php
define('MMH_SUPABASE_URL', 'https://your-project-ref.supabase.co');
define('MMH_SUPABASE_ANON_KEY', 'your-supabase-anon-key');
define('MMH_SUPABASE_SERVICE_ROLE_KEY', 'your-service-role-key');
define('MMH_SUPABASE_FUNCTIONS_BASE_URL', 'https://your-project-ref.supabase.co/functions/v1');
define('MMH_STRIPE_PUBLISHABLE_KEY', 'pk_test_or_live_replace_me');
```

`MMH_SUPABASE_SERVICE_ROLE_KEY` must never be printed into the page or added to `.env.local`. The plugin only uses it server-side to sync event records into Supabase when Miles saves an event.

1. Build the plugin:

```bash
npm run build
```

2. Zip the `plugin/` directory.
3. Upload it in WordPress admin under Plugins.
4. Activate the plugin.
5. Open WordPress admin → Settings → Permalinks, then click "Save Changes" once. This flushes rewrite rules if the plugin was updated over an existing install.
6. Confirm these plugin-owned public routes load:

```text
/events/
/events/category/{category-slug}/
/events/{event-slug}/
```

7. Once the new flow works in WordPress, remove or hide the old WooCommerce event purchase UI.

Shortcodes still exist as fallback/dev tools, but they are not the preferred production integration:

```text
[events_checkout event_id="fantasy-life-drawing-2026-05-26"]
[events_listing category="world-weaver-workshops"]
```

## WordPress Event CMS

The plugin now registers:

```text
Post type: mmh_event
Taxonomy: mmh_event_category
```

In WP admin, use:

```text
MMH Events → Add New
MMH Events → Event Categories
```

Create a category such as:

```text
Worldweaver Workshops
```

Then assign events to that category. Each event editor now has grouped fields for:

```text
Event setup: date, time, location, capacity, and ticket prices
Public event copy: brief overview, more details, what you get, good for, what to bring, accessibility, venue/access copy, and cancellation policy
Images: featured image/hero image and gallery image URLs
Teacher and reviews: teacher copy and ClassBento URLs
```

Ticket prices are entered in AUD in WordPress, then stored as cents internally for Stripe/Supabase compatibility.

When an event is saved and the service-role key is configured, the plugin upserts that event into Supabase. If the sync fails, WordPress shows an admin notice and stores the last sync error on the event edit screen.

The plugin now owns the public React event routes:

```text
/events/
/events/category/{slug}/
/events/{event-slug}/
```

Shortcodes can remain as fallback tools during the transition, but Elementor shortcode pages should not be required for the production event flow.

The old WooCommerce-style URL `/product-category/workshops/` should eventually be redirected to the new event category/listing page rather than used as a dependency.

## WordPress REST API

The plugin exposes public read endpoints for the React event experience:

```text
GET /wp-json/mmh-events/v1/events
GET /wp-json/mmh-events/v1/events?category=world-weaver-workshops
GET /wp-json/mmh-events/v1/events/{event-slug}
GET /wp-json/mmh-events/v1/categories
```

The list endpoint returns:

```json
{
  "events": [],
  "categories": []
}
```

The single-event endpoint returns:

```json
{
  "event": {}
}
```

These endpoints are intentionally public because they only expose public event content. Booking/customer data stays out of public WordPress REST responses.

When the React app is running inside WordPress, the plugin automatically passes this REST base URL to React:

```text
/wp-json/mmh-events/v1
```

For local Vite testing against a WordPress install, set `VITE_WP_REST_BASE_URL` in `.env.local`, for example:

```text
VITE_WP_REST_BASE_URL=https://mmhartist.com/wp-json/mmh-events/v1
```

If that value is blank, local dev falls back to the bundled sample events.

## Local Commands

```bash
npm install
npm run dev
npm run build
```

## Dashboard Direction

The `event-status` function is the first dashboard-ready endpoint. It returns computed values such as:

```json
{
  "capacity": 30,
  "manualBookedCount": 0,
  "paidTicketCount": 15,
  "pendingTicketCount": 2,
  "availableCount": 13,
  "label": "13 seats available"
}
```

The future WordPress admin dashboard should consume this backend response rather than reimplementing capacity logic in PHP.

## WordPress Admin Bookings

The plugin includes admin-only REST endpoints for the private dashboard:

```text
GET  /wp-json/mmh-events/v1/admin/events/{event-id}/bookings
POST /wp-json/mmh-events/v1/admin/events/{event-id}/external-guests
GET  /wp-json/mmh-events/v1/admin/coupons?event_id={event-id}
POST /wp-json/mmh-events/v1/admin/coupons
PATCH /wp-json/mmh-events/v1/admin/coupons/{coupon-id}
```

These endpoints require a logged-in WordPress user with `manage_options`. They call Supabase from PHP using `MMH_SUPABASE_SERVICE_ROLE_KEY`, so customer/guest rows and the service-role key are not exposed to public React pages.

External guests are added through `public.add_external_booking`, which checks capacity atomically and creates a booking row with:

```text
status = external
source = external
amount = 0
```

Coupon management supports:

```text
percent discounts
fixed AUD discounts
complimentary/free bookings
event-specific codes
global codes
optional max uses
optional expiry date
active/inactive toggling
```

The public checkout still validates the code in Supabase, not in React.

## Confirmation Emails

The shared Supabase email helper is used by both:

```text
supabase/functions/webhook
supabase/functions/create-payment-intent
```

Paid bookings send confirmation emails after Stripe confirms `payment_intent.succeeded`. Full complimentary bookings send confirmation emails immediately after Supabase creates the `comped` booking, because Stripe is not involved.

The event sync now sends these WordPress fields to Supabase for confirmation emails:

```text
overview
venue_info
accessibility
cancellation_policy
wp_event_url
```

After changing email behavior, deploy these functions:

```bash
npx supabase functions deploy create-payment-intent --project-ref boalhqbuwrcnkugmftfz
npx supabase functions deploy webhook --project-ref boalhqbuwrcnkugmftfz
npx supabase functions deploy resend-confirmation --project-ref boalhqbuwrcnkugmftfz
npx supabase functions deploy scheduled-emails --project-ref boalhqbuwrcnkugmftfz
```

The `resend-confirmation` function is admin-only and keeps JWT verification enabled. WordPress calls it server-to-server using `MMH_SUPABASE_SERVICE_ROLE_KEY`.

The `scheduled-emails` function is also protected. It sends:

```text
Reminder email: the day before the event, based on Australia/Sydney date
Review request email: the day after the event, based on Australia/Sydney date
```

It currently targets `paid` and `comped` bookings with an email address. External/admin-added guests are intentionally excluded until Miles confirms whether they should receive automatic emails.

For manual testing, call it with JSON like:

```json
{
  "dryRun": true,
  "reminderDate": "2026-05-25",
  "reviewDate": "2026-05-27"
}
```

## Scheduled Email Cron

The `scheduled-emails` function is deployed, but production still needs a daily scheduler.

Recommended schedule:

```text
Daily at 22:00 UTC
Sydney equivalent: 8:00am AEST or 9:00am AEDT
```

This keeps the function's Australia/Sydney date calculation aligned with Miles' local morning.

In Supabase Dashboard:

```text
Integrations → Cron → New cron job
```

Use:

```text
Name: mmh-scheduled-emails
Schedule: 0 22 * * *
Method: POST
URL: https://boalhqbuwrcnkugmftfz.supabase.co/functions/v1/scheduled-emails
Headers:
  Content-Type: application/json
  Authorization: Bearer {SUPABASE_ANON_KEY}
Body:
  {}
```

Use the Supabase anon/publishable key for the bearer token. Do not use the service-role key in the cron job. The function only needs a valid JWT at the gateway; it reads its own server-side service-role secret from Edge Function secrets after the request is accepted.

## Coupon Direction

`supabase/migrations/005_pricing_coupons_email_fields.sql` adds backend-owned pricing and the `coupons` table. The browser sends ticket count plus an optional coupon code; Supabase calculates:

```text
original amount
discount amount
final amount
whether Stripe payment is required
```

For a full comp code, Supabase creates the booking with `status = 'comped'`, counts it against capacity, and does not ask Stripe for a payment.

## Reviews

The event page can display Miles' existing ClassBento review widget:

```text
https://classbento.com.au/sbshqgz5ztau-review-widget?succinct=1
```

Owned review collection is planned in `supabase/migrations/002_owned_reviews.sql`, but should not be enabled until email sender details and review moderation requirements are confirmed with Miles.

Current recipient email:

```text
RESEND_TO_MILES=milesmarceloart@gmail.com
```

For production sending, use a verified domain sender such as:

```text
RESEND_FROM=bookings@mmhartist.com
```

and set Miles' Gmail as the reply-to/notification address.
