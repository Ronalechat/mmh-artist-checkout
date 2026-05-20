type SupabaseClientLike = any;

export type BookingWithEvent = {
  id: string;
  status: string;
  source: string;
  name: string;
  email: string;
  phone: string;
  notes: string | null;
  ticket_count: number;
  original_amount: number;
  discount_amount: number;
  amount: number;
  currency: string;
  coupon_code: string | null;
  buyer_email_sent_at: string | null;
  owner_email_sent_at: string | null;
  confirmation_email_sent_at: string | null;
  reminder_email_sent_at: string | null;
  review_email_sent_at: string | null;
  events: {
    title: string;
    overview: string | null;
    event_date_iso: string | null;
    event_date: string;
    event_time: string;
    event_end_time: string | null;
    reminder_send_time: string | null;
    review_send_time: string | null;
    email_timezone: string | null;
    location: string;
    venue_info: string | null;
    accessibility: string | null;
    cancellation_policy: string | null;
    wp_event_url: string | null;
    review_url: string | null;
  };
};

type SendBookingConfirmationOptions = {
  forceBuyer?: boolean;
  forceOwner?: boolean;
  throwOnError?: boolean;
};

const bookingSelect = [
  'id',
  'status',
  'source',
  'name',
  'email',
  'phone',
  'notes',
  'ticket_count',
  'original_amount',
  'discount_amount',
  'amount',
  'currency',
  'coupon_code',
  'buyer_email_sent_at',
  'owner_email_sent_at',
  'confirmation_email_sent_at',
  'reminder_email_sent_at',
  'review_email_sent_at',
  'events(title,overview,event_date_iso,event_date,event_time,event_end_time,reminder_send_time,review_send_time,email_timezone,location,venue_info,accessibility,cancellation_policy,wp_event_url,review_url)',
].join(',');

export function canSendEmail() {
  return Boolean(Deno.env.get('RESEND_API_KEY') && Deno.env.get('RESEND_FROM'));
}

function formatAud(cents: number) {
  return new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency: 'AUD',
  }).format(cents / 100);
}

function escapeHtml(value: string | null | undefined) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function paragraphs(value: string | null | undefined) {
  return String(value ?? '')
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replaceAll('\n', '<br />')}</p>`)
    .join('');
}

async function sendEmail(to: string, subject: string, html: string) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: Deno.env.get('RESEND_FROM'),
      to,
      subject,
      html,
    }),
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Resend failed: ${message}`);
  }
}

function emailShell(title: string, body: string) {
  return `
    <div style="background:#f7f0e4;color:#171310;font-family:Arial,sans-serif;line-height:1.55;padding:24px;">
      <div style="background:#fffaf1;border:1px solid rgba(23,19,16,0.14);margin:0 auto;max-width:640px;padding:28px;">
        <h1 style="font-family:Georgia,serif;font-size:30px;line-height:1.08;margin:0 0 18px;">${escapeHtml(title)}</h1>
        ${body}
      </div>
    </div>
  `;
}

function eventDetailsList(booking: BookingWithEvent) {
  return `
    <dl>
      <dt>Event</dt><dd>${escapeHtml(booking.events.title)}</dd>
      <dt>Date</dt><dd>${escapeHtml(booking.events.event_date)}</dd>
      <dt>Time</dt><dd>${escapeHtml(booking.events.event_time)}</dd>
      <dt>Location</dt><dd>${escapeHtml(booking.events.location)}</dd>
      <dt>Tickets</dt><dd>${booking.ticket_count}</dd>
      <dt>Total</dt><dd>${formatAud(booking.amount)}</dd>
      ${booking.discount_amount > 0 ? `<dt>Discount</dt><dd>${formatAud(booking.discount_amount)}${booking.coupon_code ? ` (${escapeHtml(booking.coupon_code)})` : ''}</dd>` : ''}
    </dl>
  `;
}

function buyerEmailHtml(booking: BookingWithEvent) {
  const body = `
    <p>Thanks ${escapeHtml(booking.name)}, your seats are booked.</p>
    ${booking.events.overview ? paragraphs(booking.events.overview) : ''}
    ${eventDetailsList(booking)}
    ${booking.events.venue_info ? `<h2>Getting there</h2>${paragraphs(booking.events.venue_info)}` : ''}
    ${booking.events.accessibility ? `<h2>Accessibility</h2>${paragraphs(booking.events.accessibility)}` : ''}
    ${booking.events.cancellation_policy ? `<h2>Cancellation policy</h2>${paragraphs(booking.events.cancellation_policy)}` : ''}
    ${booking.events.wp_event_url ? `<p><a href="${escapeHtml(booking.events.wp_event_url)}">View event details</a></p>` : ''}
  `;

  return emailShell('Your MMH Artist booking is confirmed', body);
}

function ownerEmailHtml(booking: BookingWithEvent) {
  const body = `
    ${eventDetailsList(booking)}
    <h2>Buyer details</h2>
    <dl>
      <dt>Name</dt><dd>${escapeHtml(booking.name)}</dd>
      <dt>Email</dt><dd>${escapeHtml(booking.email)}</dd>
      <dt>Phone</dt><dd>${escapeHtml(booking.phone)}</dd>
      <dt>Notes</dt><dd>${escapeHtml(booking.notes || 'None')}</dd>
      <dt>Source</dt><dd>${escapeHtml(booking.source)}</dd>
      <dt>Status</dt><dd>${escapeHtml(booking.status)}</dd>
    </dl>
  `;

  return emailShell('New MMH Artist booking', body);
}

function reminderEmailHtml(booking: BookingWithEvent) {
  const body = `
    <p>Hi ${escapeHtml(booking.name)}, this is a quick reminder that your MMH Artist workshop is tomorrow.</p>
    ${eventDetailsList(booking)}
    ${booking.events.venue_info ? `<h2>Getting there</h2>${paragraphs(booking.events.venue_info)}` : ''}
    ${booking.events.accessibility ? `<h2>Accessibility</h2>${paragraphs(booking.events.accessibility)}` : ''}
    ${booking.events.wp_event_url ? `<p><a href="${escapeHtml(booking.events.wp_event_url)}">View event details</a></p>` : ''}
  `;

  return emailShell(`Reminder: ${booking.events.title}`, body);
}

function reviewRequestEmailHtml(booking: BookingWithEvent) {
  const reviewUrl = booking.events.review_url || booking.events.wp_event_url;
  const body = `
    <p>Thanks ${escapeHtml(booking.name)} for joining ${escapeHtml(booking.events.title)}.</p>
    <p>Miles would love to hear how the class felt for you. Your review helps future students know what kind of creative space they are stepping into.</p>
    ${reviewUrl ? `<p><a href="${escapeHtml(reviewUrl)}">Leave a review</a></p>` : ''}
  `;

  return emailShell('Thank you for joining MMH Artist', body);
}

export async function getBookingWithEvent(supabase: SupabaseClientLike, bookingId: string) {
  const { data, error } = await supabase
    .from('bookings')
    .select(bookingSelect)
    .eq('id', bookingId)
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as BookingWithEvent | null;
}

export async function sendBookingConfirmationEmails(
  supabase: SupabaseClientLike,
  bookingId: string,
  options: SendBookingConfirmationOptions = {},
) {
  const booking = await getBookingWithEvent(supabase, bookingId);

  if (!booking) {
    if (options.throwOnError) {
      throw new Error('Booking not found');
    }

    return { sentBuyer: false, sentOwner: false };
  }

  if (!canSendEmail()) {
    if (options.throwOnError) {
      throw new Error('Resend is not configured for email sending');
    }

    return { sentBuyer: false, sentOwner: false };
  }

  let sentBuyer = false;
  let sentOwner = false;

  try {
    if (options.forceBuyer || (!booking.buyer_email_sent_at && !booking.confirmation_email_sent_at)) {
      await sendEmail(
        booking.email,
        `Booking confirmed: ${booking.events.title}`,
        buyerEmailHtml(booking),
      );

      await supabase
        .from('bookings')
        .update({
          buyer_email_sent_at: new Date().toISOString(),
          confirmation_email_sent_at: new Date().toISOString(),
          email_error: null,
        })
        .eq('id', booking.id);

      sentBuyer = true;
    }

    const milesEmail = Deno.env.get('RESEND_TO_MILES');
    if (milesEmail && (options.forceOwner || !booking.owner_email_sent_at)) {
      await sendEmail(
        milesEmail,
        `New booking: ${booking.events.title}`,
        ownerEmailHtml(booking),
      );

      await supabase
        .from('bookings')
        .update({
          owner_email_sent_at: new Date().toISOString(),
          email_error: null,
        })
        .eq('id', booking.id);

      sentOwner = true;
    }
  } catch (error) {
    await supabase
      .from('bookings')
      .update({
        email_error: error instanceof Error ? error.message : 'Email sending failed',
      })
      .eq('id', booking.id);

    if (options.throwOnError) {
      throw error;
    }
  }

  return { sentBuyer, sentOwner };
}

export async function sendBookingReminderEmail(
  supabase: SupabaseClientLike,
  bookingId: string,
  options: { force?: boolean; throwOnError?: boolean } = {},
) {
  const booking = await getBookingWithEvent(supabase, bookingId);

  if (!booking) {
    if (options.throwOnError) throw new Error('Booking not found');
    return { sent: false };
  }

  if (!canSendEmail()) {
    if (options.throwOnError) throw new Error('Resend is not configured for email sending');
    return { sent: false };
  }

  if (!booking.email) {
    return { sent: false };
  }

  if (!options.force && booking.reminder_email_sent_at) {
    return { sent: false };
  }

  try {
    await sendEmail(
      booking.email,
      `Reminder: ${booking.events.title} is tomorrow`,
      reminderEmailHtml(booking),
    );

    await supabase
      .from('bookings')
      .update({
        reminder_email_sent_at: new Date().toISOString(),
        email_error: null,
      })
      .eq('id', booking.id);

    return { sent: true };
  } catch (error) {
    await supabase
      .from('bookings')
      .update({
        email_error: error instanceof Error ? error.message : 'Reminder email sending failed',
      })
      .eq('id', booking.id);

    if (options.throwOnError) throw error;
    return { sent: false };
  }
}

export async function sendBookingReviewRequestEmail(
  supabase: SupabaseClientLike,
  bookingId: string,
  options: { force?: boolean; throwOnError?: boolean } = {},
) {
  const booking = await getBookingWithEvent(supabase, bookingId);

  if (!booking) {
    if (options.throwOnError) throw new Error('Booking not found');
    return { sent: false };
  }

  if (!canSendEmail()) {
    if (options.throwOnError) throw new Error('Resend is not configured for email sending');
    return { sent: false };
  }

  if (!booking.email) {
    return { sent: false };
  }

  if (!options.force && booking.review_email_sent_at) {
    return { sent: false };
  }

  try {
    await sendEmail(
      booking.email,
      `Thank you for joining ${booking.events.title}`,
      reviewRequestEmailHtml(booking),
    );

    await supabase
      .from('bookings')
      .update({
        review_email_sent_at: new Date().toISOString(),
        email_error: null,
      })
      .eq('id', booking.id);

    return { sent: true };
  } catch (error) {
    await supabase
      .from('bookings')
      .update({
        email_error: error instanceof Error ? error.message : 'Review request email sending failed',
      })
      .eq('id', booking.id);

    if (options.throwOnError) throw error;
    return { sent: false };
  }
}
