# MMH Artist Events Design Direction

This checkout work is now a contained test bed for a broader MMH Artist design system. The rest of the site should stay structurally unchanged until Miles approves the direction.

## Product Flow

The event experience should follow a Class Bento-style journey:

1. Events page: browse, filter, compare, and choose.
2. Event detail page: understand the class, date/time, location, inclusions, notes, and availability.
3. Checkout modal: select tickets, enter attendee details, and pay.

The React app now models this flow with production-shaped `/events/` routes, with WordPress rendering a plugin-owned shell and React owning the public experience inside it.

## WordPress As CMS

Long term, WordPress should own event content:

- title
- description
- hero image
- date/time
- location
- what is included
- who it is for
- notes / FAQ

Supabase should own operational data:

- capacity
- admin-added/external guests
- paid bookings
- pending reservations
- payment state
- coupon/discount state
- email lifecycle state

React should own the booking experience:

- browse/detail UI
- live availability
- ticket selection
- attendee form
- Stripe payment
- sold out state

## Visual Direction

Use the events page as the design pilot:

- calm, gallery-like structure
- art-led hero imagery
- stronger editorial headings
- restrained warm neutrals
- one earthy non-brown accent, such as muted moss
- fewer default WordPress/e-commerce patterns

## Typography

Recommended display font: Fraunces.

Recommended detail serif: Spectral.

Use Fraunces for:

- event titles
- page section headings
- modal title moments

Use Spectral for:

- event descriptions
- list/detail copy
- practical notes
- class information blocks

Avoid display fonts for:

- long body text
- dashboard/admin data
- dense form labels

## Colour Tokens

```text
Ink bark:      #171310
Parchment:     #F4EAD7
Deep moss:     #3F4A32
Fern:          #6E7A4E
Muted copper:  #A66B45
Lichen:        #B8B78A
Soft line:     rgba(23, 19, 16, 0.14)
```

## Future Site Expansion

After Miles approves the event-page direction, the same system could be applied across the wider site:

- homepage type and spacing refresh
- button system
- event listing archive
- workshop detail template
- gallery/shop navigation polish
- global CSS overrides through WordPress admin/customizer where safe
- Elementor pattern cleanup

The pitch is not "redesign the whole site" immediately. It is: prove the direction on the event booking flow, then expand it carefully.

## Reviews Strategy

Use both review sources:

1. ClassBento reviews for immediate social proof.
2. Owned MMH reviews for long-term independence.

Current ClassBento embed:

```html
<iframe
  id="cbIframe"
  src="https://classbento.com.au/sbshqgz5ztau-review-widget?succinct=1"
  style="width:1px;min-width:100%;height:750px"
  frameborder="0">
</iframe>
```

The owned review system should be a later enhancement:

- create a `review_requests` row after a successful booking
- send review email after the event date has passed
- secure the form with a random token
- save reviews as pending
- let Miles approve/hide reviews in the WordPress dashboard
- show only approved owned reviews publicly

This gives Miles social proof now and a review archive he controls later.
