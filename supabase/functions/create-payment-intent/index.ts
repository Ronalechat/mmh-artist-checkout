import Stripe from 'https://esm.sh/stripe@16.12.0?target=deno';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';
import { corsHeaders, handleOptions } from '../_shared/cors.ts';
import { sendBookingConfirmationEmails } from '../_shared/booking-email.ts';

type RequestBody = {
  eventId: string;
  ticketCount: 1 | 2;
  couponCode?: string;
  attendee: {
    name: string;
    email: string;
    phone: string;
    notes?: string;
  };
};

type ReservationResponse = {
  booking_id: string;
  available_count: number;
  original_amount: number;
  discount_amount: number;
  amount: number;
  currency: string;
  coupon_code: string | null;
  payment_required: boolean;
  booking_status: string;
};

Deno.serve(async (request) => {
  const optionsResponse = handleOptions(request);
  if (optionsResponse) return optionsResponse;

  try {
    if (request.method !== 'POST') {
      return Response.json({ error: 'Method not allowed' }, { status: 405, headers: corsHeaders });
    }

    const body = (await request.json()) as RequestBody;

    if (!body.eventId || !body.ticketCount || !body.attendee?.name || !body.attendee?.email || !body.attendee?.phone) {
      return Response.json({ error: 'Missing required checkout details' }, { status: 400, headers: corsHeaders });
    }

    const supabase = createClient(
      Deno.env.get('MMH_SUPABASE_URL') ?? '',
      Deno.env.get('MMH_SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const { data, error } = await supabase.rpc('reserve_booking', {
      target_wp_event_id: body.eventId,
      buyer_name: body.attendee.name,
      buyer_email: body.attendee.email,
      buyer_phone: body.attendee.phone,
      buyer_notes: body.attendee.notes ?? null,
      requested_ticket_count: body.ticketCount,
      requested_coupon_code: body.couponCode ?? null,
    });

    if (error || !data?.[0]) {
      return Response.json(
        { error: error?.message ?? 'Unable to reserve seats' },
        { status: 409, headers: corsHeaders },
      );
    }

    const reservation = data[0] as ReservationResponse;

    if (!reservation.payment_required) {
      await sendBookingConfirmationEmails(supabase, reservation.booking_id);

      return Response.json(
        {
          bookingId: reservation.booking_id,
          paymentRequired: false,
          bookingStatus: reservation.booking_status,
          availableCount: reservation.available_count,
          originalAmount: reservation.original_amount,
          discountAmount: reservation.discount_amount,
          amount: reservation.amount,
          currency: reservation.currency,
          couponCode: reservation.coupon_code,
        },
        { headers: corsHeaders },
      );
    }

    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', {
      apiVersion: '2024-06-20',
    });

    try {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: reservation.amount,
        currency: reservation.currency,
        payment_method_types: ['card'],
        metadata: {
          booking_id: reservation.booking_id,
          event_id: body.eventId,
          ticket_count: String(body.ticketCount),
          coupon_code: reservation.coupon_code ?? '',
        },
        receipt_email: body.attendee.email,
      });

      if (!paymentIntent.client_secret) {
        throw new Error('Stripe did not return a client secret');
      }

      return Response.json(
        {
          clientSecret: paymentIntent.client_secret,
          bookingId: reservation.booking_id,
          paymentRequired: true,
          bookingStatus: reservation.booking_status,
          availableCount: reservation.available_count,
          originalAmount: reservation.original_amount,
          discountAmount: reservation.discount_amount,
          amount: reservation.amount,
          currency: reservation.currency,
          couponCode: reservation.coupon_code,
        },
        { headers: corsHeaders },
      );
    } catch (stripeError) {
      await supabase.rpc('release_booking', {
        target_booking_id: reservation.booking_id,
        target_status: 'failed',
      });

      throw stripeError;
    }
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Unable to create payment intent' },
      { status: 500, headers: corsHeaders },
    );
  }
});
