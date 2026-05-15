# MMH Artist Event Design System

This guide describes the reusable components used by the event booking test bed. The goal is parity with the existing WordPress/Woo category experience, but with a cleaner MMH-specific visual language.

## Site Audit Notes

Observed from the live site:

- MMH Artist is personal and handmade, not corporate.
- Navigation is simple and menu-led: Gallery, Workshops, Shop, Contact.
- The site language is humble and direct: "Hello! I’m Miles", "Everything is hand-painted and hand-made in my studio", "Thanks for looking!".
- Existing category language matters. Workshops are grouped under specific named workshop/category experiences, such as `Worldweaver Workshops`.
- The visual tone should feel handmade, illustrative, fantasy-adjacent, and small-studio.
- The interface should not drift into modern SaaS polish, generic ecommerce templates, or rounded tech-company controls.

Working design target:

```text
handmade artist workshop
fantasy woodland / art studio
calm, practical, warm
not cute, not corporate, not Shopify-default
```

## Foundations

### Fonts

- Display: `Fraunces`
  Used for event titles, section headings, and expressive editorial moments.
- UI Sans: `Outfit`
  Used for filters, buttons, metadata, admin/dashboards, and compact interface text.
- Detail Serif: `Spectral`
  Used for descriptions, list copy, class details, teacher notes, and other long-form event text.

### Palette

```text
Ink bark:      #171310
Parchment:     #F4EAD7
Deep moss:     #3F4A32
Fern:          #6E7A4E
Muted copper:  #A66B45
Lichen:        #B8B78A
```

Use moss for structure and category/action grounding. Use copper sparingly for warmth and category labels. Avoid large brown blocks.

### Shape And Radius

Miles' site uses more squared, practical UI shapes. Do not use soft SaaS pill/card styling as the default.

Rules:

- Standard component radius: `3px` to `4px`.
- Large media radius: `0px` to `4px`.
- Buttons: squared corners, usually `3px`.
- Pills are allowed only when the existing source pattern is pill-like, such as filter chips or the ClassBento "see more reviews" style.
- Cards should feel like framed print/product blocks, not app cards.
- Avoid big `8px+` radii unless an embedded third-party widget forces it.

### Buttons

Buttons should feel handmade/site-native, not tech-company polished.

Primary button:

```text
background: deep moss
text: parchment
radius: 3px
font: Outfit 700/800
height: 44-52px
```

Secondary/back button:

```text
transparent background
muted copper text
thin copper border
radius: 3px
no filled wash unless active/pressed
```

Category links:

```text
uppercase
muted copper
text link behaviour
underline on hover
```

### Copy Rules

- Prefer Miles' existing copy when available.
- Do not invent generic community/review language.
- Event-specific review lead-ins should come from the event CMS fields.
- Public users should see available capacity only.
- Private paid/pending/revenue details belong in the dashboard.

## Components

### `EventFilters`

Purpose: generic event discovery filters.

Current variants:

- `upcoming`
- `month`
- `weekends`
- `available`

Expected future variants:

- venue/location
- workshop type
- age group
- sold-out/available

Shape rule: filters may remain pill-like because they are filtering controls, but they should be flatter and quieter than SaaS chips.

### `EventCalendar`

Purpose: date-first event discovery.

Rules:

- only past dates are disabled
- future dates without events are still clickable and may show an empty filtered state
- highlighted days have events
- selected day filters event cards
- month navigation is required once events span more than one month

### `EventCard`

Purpose: event listing card.

Rules:

- the full card opens the event detail view
- the category label is a small supporting badge/link in the metadata area
- current category example: `Worldweaver Workshops`
- card metadata should stay compact: date, time, location
- use squared corners
- category link must be visible on listing and detail views

Category parity:

The existing site uses category pages such as:

```text
https://mmhartist.com/product-category/workshops/
```

The React event card models this as:

```ts
categoryTitle
categoryUrl
```

The WordPress CMS layer models this with:

```text
Post type: mmh_event
Taxonomy: mmh_event_category
Route: /events/category/world-weaver-workshops/
```

### `EventGallery`

Purpose: event detail image gallery.

Rules:

- main image supports cursor-position zoom on desktop
- corner magnify/expand control opens the lightbox
- thumbnails switch the main image
- lightbox works for mobile/touch

### `EventReviews`

Purpose: social proof section.

Rules:

- no heavy nested containers
- uses ClassBento widget
- third-party iframe internals cannot be styled from our CSS
- link label should be humble and direct: `See more reviews`
- lead-in copy should come from event content, not hardcoded generic copy
- style should feel integrated into the page, not like a promotional banner

### Booking Panel

Purpose: public booking CTA.

Rules:

- public users see available seats only
- paid/pending/revenue stay private in Miles' dashboard
- button opens the modal checkout
- panel radius should match the squared system

### Dashboard Metrics

Purpose: private owner view.

Allowed private data:

- paid seats
- pending holds
- available seats
- revenue estimate
- future recent bookings

Do not expose this data on the public event page except available capacity.

## WordPress CMS Direction

The eventual CMS model should provide:

```text
title
slug
category title
category slug
dateIso
time
location
capacity
single ticket price
two-ticket price
hero image
gallery images
brief overview
more details heading
more details
what you get
good for
what to bring / before you arrive
accessibility information
venue/access information for emails
cancellation/refund policy
teacher title
teacher description
reviews heading
reviews intro
ClassBento review widget URL
ClassBento profile URL
```

Supabase remains the source of truth for booking/capacity/payment data.
