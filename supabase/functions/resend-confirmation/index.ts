import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';
import { sendBookingConfirmationEmails } from '../_shared/booking-email.ts';

type RequestBody = {
  bookingId: string;
};

Deno.serve(async (request) => {
  try {
    if (request.method !== 'POST') {
      return Response.json({ error: 'Method not allowed' }, { status: 405 });
    }

    const body = (await request.json()) as RequestBody;

    if (!body.bookingId) {
      return Response.json({ error: 'Missing bookingId' }, { status: 400 });
    }

    const supabase = createClient(
      Deno.env.get('MMH_SUPABASE_URL') ?? '',
      Deno.env.get('MMH_SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const result = await sendBookingConfirmationEmails(supabase, body.bookingId, {
      forceBuyer: true,
      forceOwner: false,
      throwOnError: true,
    });

    return Response.json({
      bookingId: body.bookingId,
      sentBuyer: result.sentBuyer,
      sentOwner: result.sentOwner,
    });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Unable to resend confirmation email' },
      { status: 400 },
    );
  }
});
