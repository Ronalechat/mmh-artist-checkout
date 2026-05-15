import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';
import {
  sendBookingReminderEmail,
  sendBookingReviewRequestEmail,
} from '../_shared/booking-email.ts';

type RequestBody = {
  dryRun?: boolean;
  reminderDate?: string;
  reviewDate?: string;
};

type BookingRow = {
  id: string;
};

function sydneyDate(offsetDays: number) {
  const parts = new Intl.DateTimeFormat('en-AU', {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'Australia/Sydney',
    year: 'numeric',
  }).formatToParts(new Date());

  const lookup = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const baseDate = new Date(Date.UTC(Number(lookup.year), Number(lookup.month) - 1, Number(lookup.day) + offsetDays));

  return baseDate.toISOString().slice(0, 10);
}

async function getTargetBookings(supabase: any, dateIso: string, emailColumn: 'reminder_email_sent_at' | 'review_email_sent_at') {
  const { data, error } = await supabase
    .from('bookings')
    .select('id, events!inner(event_date_iso)')
    .in('status', ['paid', 'comped'])
    .neq('email', '')
    .is(emailColumn, null)
    .eq('events.event_date_iso', dateIso);

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as BookingRow[];
}

Deno.serve(async (request) => {
  try {
    if (request.method !== 'POST') {
      return Response.json({ error: 'Method not allowed' }, { status: 405 });
    }

    const body = await request.json().catch(() => ({})) as RequestBody;
    const reminderDate = body.reminderDate || sydneyDate(1);
    const reviewDate = body.reviewDate || sydneyDate(-1);
    const dryRun = Boolean(body.dryRun);
    const supabase = createClient(
      Deno.env.get('MMH_SUPABASE_URL') ?? '',
      Deno.env.get('MMH_SUPABASE_SERVICE_ROLE_KEY') ?? '',
    ) as any;

    const reminderBookings = await getTargetBookings(supabase, reminderDate, 'reminder_email_sent_at');
    const reviewBookings = await getTargetBookings(supabase, reviewDate, 'review_email_sent_at');
    let remindersSent = 0;
    let reviewsSent = 0;

    if (!dryRun) {
      for (const booking of reminderBookings) {
        const result = await sendBookingReminderEmail(supabase, booking.id);
        if (result.sent) remindersSent += 1;
      }

      for (const booking of reviewBookings) {
        const result = await sendBookingReviewRequestEmail(supabase, booking.id);
        if (result.sent) reviewsSent += 1;
      }
    }

    return Response.json({
      dryRun,
      reminderDate,
      reminderTargets: reminderBookings.length,
      remindersSent,
      reviewDate,
      reviewTargets: reviewBookings.length,
      reviewsSent,
    });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Unable to process scheduled emails' },
      { status: 400 },
    );
  }
});
