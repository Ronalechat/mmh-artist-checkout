import Stripe from 'https://esm.sh/stripe@16.12.0?target=deno';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';
import { sendBookingConfirmationEmails } from '../_shared/booking-email.ts';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', {
  apiVersion: '2024-06-20',
});

Deno.serve(async (request) => {
  try {
    const signature = request.headers.get('stripe-signature');
    const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');

    if (!signature || !webhookSecret) {
      return Response.json({ error: 'Missing webhook signature' }, { status: 400 });
    }

    const body = await request.text();
    const event = await stripe.webhooks.constructEventAsync(body, signature, webhookSecret);

    const supabase = createClient(
      Deno.env.get('MMH_SUPABASE_URL') ?? '',
      Deno.env.get('MMH_SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const { error: eventInsertError } = await supabase.from('webhook_events').insert({
      id: event.id,
      type: event.type,
      payload: event,
    });

    if (eventInsertError) {
      if (eventInsertError.code === '23505') {
        return Response.json({ received: true, duplicate: true });
      }

      return Response.json(
        { error: `Unable to record webhook event: ${eventInsertError.message}` },
        { status: 500 },
      );
    }

    if (event.type === 'payment_intent.succeeded') {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      const bookingId = paymentIntent.metadata.booking_id;

      if (bookingId) {
        await supabase.rpc('confirm_booking', {
          target_booking_id: bookingId,
          target_payment_intent: paymentIntent.id,
        });

        await sendBookingConfirmationEmails(supabase, bookingId);
      }
    }

    if (event.type === 'payment_intent.payment_failed' || event.type === 'payment_intent.canceled') {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      const bookingId = paymentIntent.metadata.booking_id;

      if (bookingId) {
        await supabase.rpc('release_booking', {
          target_booking_id: bookingId,
          target_status: 'failed',
        });
      }
    }

    return Response.json({ received: true });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Webhook error' },
      { status: 400 },
    );
  }
});
