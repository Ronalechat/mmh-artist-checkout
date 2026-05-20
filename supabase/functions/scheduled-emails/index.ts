import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';
import {
  sendBookingReminderEmail,
  sendBookingReviewRequestEmail,
} from '../_shared/booking-email.ts';
import {
  addDays,
  getReminderEventIds,
  getReviewEventIds,
  type ScheduledEventRow,
  zonedDate,
} from '../_shared/scheduled-email-rules.ts';

type RequestBody = {
  dryRun?: boolean;
  reminderDate?: string;
  reviewDate?: string;
  now?: string;
};

type BookingRow = {
  id: string;
};

async function getTargetBookings(supabase: any, eventIds: string[], emailColumn: 'reminder_email_sent_at' | 'review_email_sent_at') {
  if (eventIds.length === 0) {
    return [] as BookingRow[];
  }

  const { data, error } = await supabase
    .from('bookings')
    .select('id')
    .in('status', ['paid', 'comped', 'external'])
    .in('event_id', eventIds)
    .neq('email', '')
    .is(emailColumn, null);

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as BookingRow[];
}

async function getScheduledEvents(supabase: any, dateIsoValues: string[]) {
  const uniqueDates = [...new Set(dateIsoValues)];

  const { data, error } = await supabase
    .from('events')
    .select('id,event_date_iso,reminder_send_time,review_send_time,email_timezone')
    .in('event_date_iso', uniqueDates)
    .eq('status', 'active');

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as ScheduledEventRow[];
}

Deno.serve(async (request) => {
  try {
    if (request.method !== 'POST') {
      return Response.json({ error: 'Method not allowed' }, { status: 405 });
    }

    const body = await request.json().catch(() => ({})) as RequestBody;
    const now = body.now ? new Date(body.now) : new Date();
    if (Number.isNaN(now.getTime())) {
      throw new Error('Invalid now value');
    }

    const todaySydney = zonedDate(now);
    const reminderDate = body.reminderDate || addDays(todaySydney, 1);
    const reviewDate = body.reviewDate || todaySydney;
    const dryRun = Boolean(body.dryRun);
    const supabase = createClient(
      Deno.env.get('MMH_SUPABASE_URL') ?? '',
      Deno.env.get('MMH_SUPABASE_SERVICE_ROLE_KEY') ?? '',
    ) as any;

    const events = await getScheduledEvents(supabase, [reminderDate, reviewDate]);
    const reminderEventIds = getReminderEventIds(events, reminderDate, now);
    const reviewEventIds = getReviewEventIds(events, reviewDate, now);

    const reminderBookings = await getTargetBookings(supabase, reminderEventIds, 'reminder_email_sent_at');
    const reviewBookings = await getTargetBookings(supabase, reviewEventIds, 'review_email_sent_at');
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
      now: now.toISOString(),
      reminderDate,
      reminderEventTargets: reminderEventIds.length,
      reminderTargets: reminderBookings.length,
      remindersSent,
      reviewDate,
      reviewEventTargets: reviewEventIds.length,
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
