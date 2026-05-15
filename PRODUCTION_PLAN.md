# MMH Artist Events Production Plan

This document captures the current agreed direction for the MMH Artist events system so the project can pause and resume without losing context.

## Current Direction

The project is shifting from a shortcode-only checkout prototype into a production event booking system.

The production model is:

- WordPress owns event content and categories.
- React owns the public event browsing, detail, gallery, and checkout experience.
- Supabase owns booking, capacity, coupons, guest list, and payment state.
- Stripe owns card payments and manual refunds.
- Resend owns automated email sending once the domain is verified.

The public route base is:

```text
/events/
```

Expected public routes:

```text
/events/
/events/category/{category-slug}/
/events/{event-slug}/
```

WooCommerce is not a dependency for the new system.

## Confirmed Requirements

### Public Event Experience

- Events listing page with filters, calendar/date discovery, categories, sorting, and event cards.
- Category archive pages styled in our MMH event system, not the WooCommerce category template.
- Event detail pages with:
  - hero image
  - gallery images
  - brief overview
  - more details
  - what to bring / what is included / accessibility information where supplied
  - booking panel
  - ClassBento reviews embed where available
- On mobile, the booking panel should appear after the images/hero context and before the longer description.
- Public users should see available seats only, not paid/pending/internal numbers.

### WordPress CMS

Miles should be able to create and edit events in WordPress without touching React, Supabase, or Stripe.

Per-event editable fields should include:

- title
- slug
- category/categories
- short overview
- more details
- date
- time
- location
- capacity
- single ticket price
- double ticket price
- hero image
- gallery images
- venue/access information
- cancellation/refund policy
- ClassBento review widget/profile URLs
- optional review lead-in copy

Miles wants to customise capacity per event and edit events after publishing.

### Booking And Capacity

- Capacity is capacity.
- Buying the two-ticket deal counts as two seats.
- Capacity must be enforced atomically in Supabase.
- Pending checkout holds should reserve seats temporarily and then expire.
- Failed/abandoned checkouts should release seats automatically.
- Every published bookable WordPress event should sync to Supabase on save/publish.
- The first visitor should not be responsible for creating the Supabase event record.

### Checkout Modal

Current intended flow:

1. Ticket selection.
2. Attendee details.
3. Reserved/payment step.

The coupon field belongs in the reserved/payment step, after attendee details and before card payment.

This step should communicate that the place is temporarily reserved.

If a coupon discounts the booking, the server calculates the final amount and Stripe charges the discounted amount.

If a coupon makes the booking free, the system should confirm it as complimentary without creating a Stripe card payment.

Attendee fields:

- name
- email
- phone
- notes/additional info

### Coupons, Discounts, And Complimentary Tickets

Miles wants to generate coupons/discounts or complimentary tickets for future models and special guests.

Recommended coupon fields:

- code
- discount type: percent, fixed amount, or complimentary/free
- discount value
- optional event restriction
- max uses
- expiry date
- active/inactive

The backend must validate coupons. React should never decide final pricing.

### External Guests

Miles said:

> Alternatively/additionally to complimentary tickets - an option to add external guest details to the event list?

Likely meaning:

- Miles may want to manually add guests to an event from WordPress admin.
- These people should appear on the event guest list.
- They may be complimentary guests, models, special guests, collaborators, or people booked outside the site.
- They should count against capacity if they are attending.

Clarification still needed from Miles:

- Does "external guest details" mean manually adding guests in admin?
- Should admin-added guests receive confirmation/reminder/review emails?
- Should admin-added guests require phone number and notes, or just name/email?

Recommended implementation:

- Add an admin "Add guest to event" flow.
- Store these as bookings with source/status fields rather than a completely separate table.
- Count them toward capacity.

### Emails

Sender email:

```text
hello@mmhartist.com
```

Notification recipient:

```text
milesmarceloart@gmail.com
```

Email requirements from Miles:

- Confirmation email with:
  - booking information
  - event details
  - attendee details
  - payment details
  - venue/access information
  - cancellation/refund policy
- Ability to resend confirmation email if needed.
- Reminder email sent the day before the event.
- Post-event thank you email with review request.

Recommended email implementation:

- Send confirmation from the Stripe webhook after successful payment.
- Store email sent timestamps/statuses on the booking.
- Add a WordPress admin resend action.
- Use a scheduled Supabase function for reminder and post-event emails.
- Avoid relying on WP-Cron for important scheduled email delivery.

### Refunds And Cancellations

Miles will handle refunds manually through Stripe for now.

Policy text from Miles:

```text
You can cancel this class up to 3 days before the date. Cancellations after this are not refundable, but can be used as a credit to put towards your next class.
```

### DNS And Resend

The active nameservers for `mmhartist.com` are:

```text
ns8673.hostgator.com
ns8674.hostgator.com
```

This means DNS is most likely managed in HostGator/cPanel, even if the domain was originally registered through WordPress.com.

To send from `hello@mmhartist.com`, Resend will provide DNS records that must be added in HostGator's DNS/Zone Editor.

Blocked until Miles confirms/provides HostGator/cPanel access or adds the records himself.

### Stripe

Payments should go to Miles' bank account through his Stripe account.

Still needed before production:

- live Stripe publishable key
- live Stripe secret key
- live webhook signing secret
- successful live test transaction

Stripe test mode remains fine during development.

## Architecture Changes Needed

### WordPress Plugin

Primary file:

```text
plugin/events-checkout.php
```

Needs to provide:

- `mmh_event` custom post type.
- `mmh_event_category` taxonomy.
- `/events/` archive handling. Done locally.
- `/events/category/{slug}/` category handling. Done locally.
- `/events/{slug}/` detail handling. Done locally.
- WordPress REST endpoints for events/categories. Done locally.
- Admin settings for public runtime config.
- Event meta fields suitable for Miles. Done locally.
- Supabase sync on event save/publish. Done locally; requires server-side WordPress constants before production testing.
- Admin notice when sync fails. Done locally.
- Basic admin event capacity/guest list view. Done locally.
- Admin external guest addition. Done locally; requires migration 006 and WordPress server constants before testing.
- Coupon creation/list/toggle admin UI. Done locally; requires WordPress admin install and server constants before testing.
- Resend confirmation email action. Done locally; requires WordPress install, server constants, and verified email sender before production testing.

Current REST endpoint contract:

```text
GET /wp-json/mmh-events/v1/events
GET /wp-json/mmh-events/v1/events?category={category-slug}
GET /wp-json/mmh-events/v1/events/{event-slug}
GET /wp-json/mmh-events/v1/categories
```

Shortcodes may remain as fallback tools, but the production route should not depend on Elementor shortcode pages.

### React App

Current status:

- React Router is installed and wired to the production route shape.
- Manual view/querystring routing has been replaced with route components.
- Event/category content is fetched from the WordPress REST endpoints when a REST base URL is available.
- Local fallback data remains for Vite/dev preview.
- Localized config is kept for runtime values:
  - Supabase URL
  - Supabase anon key
  - Stripe publishable key
  - functions base URL
  - REST base URL
- Checkout modal remains local UI state, not a route.

Expected route components:

- `EventsPage`
- `EventCategoryPage`
- `EventDetailPage`
- shared `CheckoutModal`

### Supabase

Current status:

- `supabase/migrations/005_pricing_coupons_email_fields.sql` drafts the production pricing/coupon/email field upgrade.
- `supabase/migrations/007_event_email_content.sql` adds event fields needed in confirmation emails.
- `supabase/migrations/008_scheduled_email_fields.sql` adds machine-readable event dates and review URLs for scheduled emails.
- `create-payment-intent` now asks Supabase to calculate the final amount instead of hardcoding prices in the Edge Function.

Migration covers:

- Add WordPress sync fields:
  - `wp_post_id`
  - `wp_slug`
  - `synced_at`
- Add server-side pricing fields:
  - `ticket_single`
  - `ticket_double`
  - `currency`
- Expand booking status/source support:
  - `pending`
  - `paid`
  - `expired`
  - `failed`
  - `cancelled`
  - `comped`
  - `external`
- Coupon support.
- Email lifecycle fields/logging.
- Event email content fields:
  - `overview`
  - `venue_info`
  - `accessibility`
  - `cancellation_policy`
  - `wp_event_url`
- Scheduled email fields:
  - `event_date_iso`
  - `review_url`
- Reservation logic where Supabase calculates amount from event prices and coupon rules.

### Edge Functions

Files:

```text
supabase/functions/create-payment-intent/index.ts
supabase/functions/event-status/index.ts
supabase/functions/resend-confirmation/index.ts
supabase/functions/scheduled-emails/index.ts
supabase/functions/webhook/index.ts
```

Current status:

- `create-payment-intent` passes ticket count and coupon code to Supabase.
- Supabase returns reservation ID, final amount, discount, currency, available count, and whether payment is required.
- If payment is required, the function creates a Stripe PaymentIntent for the final amount.
- If no payment is required, Supabase creates a `comped` booking and the function returns without creating a Stripe payment.
- A shared email helper sends confirmation emails from both the Stripe webhook and the full-comp booking path.
- Confirmation emails now include event overview, venue/access information, cancellation policy, and event link where synced from WordPress.
- WordPress admin can request a buyer confirmation resend through a protected `resend-confirmation` Edge Function.
- A protected `scheduled-emails` function sends day-before reminders and day-after review requests for `paid` and `comped` bookings.

Still needed:

- Configure the production schedule/cron for `scheduled-emails` after deployment.
- Test the complete email lifecycle after Resend sender/domain verification.

## Work We Can Do Before Miles Responds

These are unblocked:

1. Prepare the WordPress deployment checklist and handoff notes.
2. Package the plugin only when explicitly requested.

These are blocked:

1. Resend sender verification until HostGator/cPanel DNS access is available.
2. Production email sending from `hello@mmhartist.com`.
3. Live Stripe credentials and live transaction.
4. Final production deployment/testing in WordPress.
5. Final handover video/call.

## Recommended Build Order

1. Add React Router and route structure. Done.
2. Split `App.tsx` into route/page components. Done.
3. Update local event model and test data. Done.
4. Add coupon-aware modal step UI. Done.
5. Draft and review Supabase migrations. Done locally; migrations 001-008 have been run in Supabase.
6. Update Supabase functions for backend-owned pricing/coupons. Done locally; functions have been deployed.
7. Upgrade WordPress plugin CMS fields. Done locally.
8. Add WordPress REST endpoints. Done locally.
9. Add WordPress-to-Supabase sync on event save/publish. Done locally; requires WP constants before testing.
10. Add admin guest list/external guest workflow. Done locally; requires migration 006 and WP constants before testing.
11. Add coupon creation/admin management. Done locally; requires WP constants before testing.
12. Add confirmation email lifecycle. Done locally; migrations 007/008 and function deploy done; production email testing still requires Resend sender/domain verification.
13. Add scheduled reminder/review email lifecycle. Done locally; migration 008 and function deploy done; production cron configuration still required.
14. Add plugin-owned `/events/` archive/category/detail route handling. Done locally.
15. Build and verify local bundle. Done locally.
16. Prepare WordPress deployment notes/checklist. Done locally; actual WordPress install/testing is still pending.
17. Add Resend DNS records.
18. Switch Stripe to live mode and test.
19. Handover walkthrough.

## Open Questions For Miles

1. Does "external guest details" mean manually adding guests from WordPress admin?
2. Should admin-added guests receive confirmation/reminder/review emails?
3. Should complimentary/external guests require phone number and notes?
4. Should coupons be event-specific, global, or both?
5. Should reminder emails send exactly 24 hours before, or at a fixed time the day before?
6. Should post-event review emails send same day, next day, or a few days later?
7. Can Miles provide HostGator/cPanel access, or will he add Resend DNS records himself?
8. Can Miles provide live Stripe credentials when ready?

## Current Technical Caveats

- The current plugin has fallback event data embedded in PHP and local React config. This is useful for dev but not the production source of truth.
- WordPress rewrite rules must be flushed after plugin activation/update if `/events/` routes 404. In admin, go to Settings → Permalinks → Save Changes.
- PHP lint has not been run locally because the local machine does not have `php` available.
- Existing ZIP files in the repo may be stale and should not be treated as final deployment packages.
- Do not package or provide a deployment ZIP until explicitly requested.
