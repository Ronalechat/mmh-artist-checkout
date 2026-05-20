# MMH Artist WordPress Deployment Checklist

Use this when the local build is ready to move into WordPress.

## 1. Before Uploading The Plugin

- Confirm Resend domain verification is green.
- Confirm Miles has completed live Stripe setup.
- Confirm you have the live Stripe publishable key.
- Confirm you have the live Stripe secret key.
- Confirm you have created the live Stripe webhook and copied its signing secret.
- Confirm Supabase migrations `001` through `010` have been run.
- Confirm Supabase functions are deployed:
  - `event-status`
  - `create-payment-intent`
  - `webhook`
  - `resend-confirmation`
  - `scheduled-emails`
- Confirm Supabase Cron job exists:
  - name: `mmh-scheduled-emails`
  - schedule: `*/15 * * * *`
  - active: `true`

## 2. Build The Plugin Locally

Run:

```bash
npm run build
```

Confirm this folder exists:

```text
plugin/dist/
```

Do not upload an old zip from the repo. Create a fresh package only when ready.

## 3. Add WordPress Server Constants

Add these in `wp-config.php` or another server-only WordPress config location.

Do not add these in Elementor, theme CSS, page content, or browser JavaScript.

```php
define('MMH_SUPABASE_URL', 'https://boalhqbuwrcnkugmftfz.supabase.co');
define('MMH_SUPABASE_ANON_KEY', 'PASTE_SUPABASE_ANON_KEY');
define('MMH_SUPABASE_SERVICE_ROLE_KEY', 'PASTE_SUPABASE_SERVICE_ROLE_KEY');
define('MMH_SUPABASE_FUNCTIONS_BASE_URL', 'https://boalhqbuwrcnkugmftfz.supabase.co/functions/v1');
define('MMH_STRIPE_PUBLISHABLE_KEY', 'PASTE_LIVE_STRIPE_PUBLISHABLE_KEY');
define('MMH_EVENTS_PRODUCTION_MODE', true);
```

The service-role key must stay server-side. It should never appear in the page source.

`MMH_EVENTS_PRODUCTION_MODE` prevents bundled demo/fallback events from appearing if real WordPress events have not been created.

## 4. Update Supabase Secrets For Live Stripe

Set these in Supabase Edge Function secrets:

```text
STRIPE_SECRET_KEY=PASTE_LIVE_STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET=PASTE_LIVE_STRIPE_WEBHOOK_SECRET
RESEND_FROM=hello@mmhartist.com
RESEND_TO_MILES=milesmarceloart@gmail.com
```

`RESEND_API_KEY`, `MMH_SUPABASE_URL`, and `MMH_SUPABASE_SERVICE_ROLE_KEY` should already be present.

## 5. Stripe Live Webhook

In Stripe live mode, create a webhook endpoint:

```text
https://boalhqbuwrcnkugmftfz.supabase.co/functions/v1/webhook
```

Subscribe to:

```text
payment_intent.succeeded
payment_intent.payment_failed
payment_intent.canceled
```

Copy the live webhook signing secret into Supabase as `STRIPE_WEBHOOK_SECRET`.

## 6. Upload And Activate Plugin

In WordPress admin:

```text
Plugins → Add New Plugin → Upload Plugin
```

Upload the fresh plugin zip, then activate it.

After activation:

```text
Settings → Permalinks → Save Changes
```

This refreshes `/events/` routing.

## 7. Create Event Categories

Go to:

```text
MMH Events → Event Categories
```

Create categories such as:

```text
Worldweaver Workshops
Illustration Studies
```

## 8. Create Events

Go to:

```text
MMH Events → Add New
```

For each event, fill:

```text
Title
Category
Featured image
Event date
Display date, if needed
Time
Event end time for review email
Reminder email send time
Location
Capacity
Single ticket price
Two-ticket price
Brief overview
More details
What you get
Good for
What to bring / before you arrive
Accessibility information
Venue/access information for emails
Cancellation/refund policy
Gallery image URLs
Teacher copy
ClassBento reviews widget URL
ClassBento profile/reviews URL
```

After saving each event, confirm there is no Supabase sync error on the edit page.

## 9. Check Public Routes

Open these:

```text
/events/
/events/category/worldweaver-workshops/
/events/{event-slug}/
```

Confirm:

```text
Events show real WordPress content
No sample/fallback events are visible
Category links stay inside /events/category/
Event detail pages load directly
Back navigation works
Mobile layout puts booking before long description
```

## 10. Check Admin Dashboard

While logged in as admin, open an event dashboard view.

Confirm:

```text
Availability loads
Guest list loads
External guest can be added
Coupons can be created
Coupons can be enabled/disabled
Confirmation email resend button appears for eligible bookings
```

## 11. Test Checkout In Live-Like Conditions

Run these before hiding the old purchase path:

```text
One-ticket paid booking
Two-ticket paid booking
Invalid coupon
Event-specific coupon
Global coupon
Complimentary coupon
Admin-added external guest
Sold out / near-sold-out behavior
Mobile checkout at 375px wide
```

Confirm:

```text
Buyer confirmation email arrives
Miles notification email arrives
Supabase booking row has correct status
Capacity decreases by correct ticket count
Stripe payment appears in the correct Stripe account
```

## 12. After Replacement Is Proven

Only after the new flow works:

```text
Hide or remove old WooCommerce booking UI
Redirect old category/product paths if needed
Record a short handover walkthrough for Miles
```
