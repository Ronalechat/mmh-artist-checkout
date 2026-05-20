import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { type Stripe } from '@stripe/stripe-js';
import { useState } from 'react';
import { createPaymentIntent, type CreatePaymentIntentResponse } from '../../lib/api';
import { formatAud } from '../../lib/money';
import type { AttendeeDetails, CheckoutRuntimeConfig, EventCheckoutConfig, TicketOption } from '../../types';
import styles from './PaymentStep.module.css';

type PaymentStepProps = {
  attendee: AttendeeDetails;
  config: CheckoutRuntimeConfig;
  event: EventCheckoutConfig;
  onBack: () => void;
  onSuccess: () => void;
  stripePromise: Promise<Stripe | null>;
  ticketCount: TicketOption;
};

export function PaymentStep({
  attendee,
  config,
  event,
  onBack,
  onSuccess,
  stripePromise,
  ticketCount,
}: PaymentStepProps) {
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [reservation, setReservation] = useState<CreatePaymentIntentResponse | null>(null);

  async function startPayment() {
    setIsLoading(true);
    setError(null);
    setReservation(null);

    try {
      const response = await createPaymentIntent(config, {
        eventId: event.wpEventId,
        ticketCount,
        couponCode: couponCode.trim() || undefined,
        attendee,
      });

      setReservation(response);

      if (!response.paymentRequired) {
        onSuccess();
        return;
      }

      if (!response.clientSecret) {
        throw new Error('Stripe did not return a client secret for this booking.');
      }

      setClientSecret(response.clientSecret);
    } catch (paymentError) {
      setError(paymentError instanceof Error ? paymentError.message : 'Unable to prepare payment.');
    } finally {
      setIsLoading(false);
    }
  }

  if (!config.stripePublishableKey || config.stripePublishableKey.includes('replace_me')) {
    return (
      <div className={styles.panel}>
        <h3>Payment setup needed</h3>
        <p>Stripe is not wired yet. Add the Stripe publishable key, then this step will render the Payment Element.</p>
        <div className={styles.actions}>
          <button className={styles.secondaryButton} onClick={onBack} type="button">
            Back
          </button>
        </div>
      </div>
    );
  }

  if (!clientSecret) {
    return (
      <div className={styles.panel}>
        <h3>Reserve your place</h3>
        <p>We will hold your seats, apply any code from Miles, then open secure card payment if there is a balance.</p>
        <label className={styles.couponField}>
          <span>Coupon or comp code</span>
          <input
            autoComplete="off"
            className={styles.couponInput}
            disabled={isLoading}
            onChange={(event) => setCouponCode(event.target.value)}
            placeholder="Optional"
            type="text"
            value={couponCode}
          />
        </label>
        {error ? <p className={styles.error}>{error}</p> : null}
        <div className={styles.actions}>
          <button className={styles.secondaryButton} onClick={onBack} type="button">
            Back
          </button>
          <button className={styles.primaryButton} disabled={isLoading} onClick={startPayment} type="button">
            {isLoading ? 'Reserving seats...' : 'Reserve seats'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <Elements options={{ clientSecret }} stripe={stripePromise}>
      <StripePaymentForm attendee={attendee} onBack={onBack} onSuccess={onSuccess} reservation={reservation} />
    </Elements>
  );
}

function StripePaymentForm({
  attendee,
  onBack,
  onSuccess,
  reservation,
}: {
  attendee: AttendeeDetails;
  onBack: () => void;
  onSuccess: () => void;
  reservation: CreatePaymentIntentResponse | null;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submitPayment() {
    if (!stripe || !elements) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const result = await stripe.confirmPayment({
        elements,
        confirmParams: {
          payment_method_data: {
            billing_details: {
              name: attendee.name,
              email: attendee.email,
              phone: attendee.phone,
              address: {
                country: 'AU',
              },
            },
          },
          return_url: window.location.href,
        },
        redirect: 'if_required',
      });

      if (result.error) {
        setError(result.error.message ?? 'Payment was not completed.');
        setIsSubmitting(false);
        return;
      }

      onSuccess();
    } catch (paymentError) {
      setError(paymentError instanceof Error ? paymentError.message : 'Payment was not completed.');
      setIsSubmitting(false);
    }
  }

  return (
    <div className={styles.panel}>
      <h3>Payment</h3>
      {reservation ? (
        <dl className={styles.quote}>
          <div>
            <dt>Tickets</dt>
            <dd>{formatAud(reservation.originalAmount)}</dd>
          </div>
          {reservation.discountAmount > 0 ? (
            <div>
              <dt>Discount{reservation.couponCode ? ` (${reservation.couponCode})` : ''}</dt>
              <dd>-{formatAud(reservation.discountAmount)}</dd>
            </div>
          ) : null}
          <div>
            <dt>Total</dt>
            <dd>{formatAud(reservation.amount)}</dd>
          </div>
        </dl>
      ) : null}
      <PaymentElement />
      {error ? <p className={styles.error}>{error}</p> : null}
      <div className={styles.actions}>
        <button className={styles.secondaryButton} onClick={onBack} type="button">
          Back
        </button>
        <button className={styles.primaryButton} disabled={!stripe || isSubmitting} onClick={submitPayment} type="button">
          {isSubmitting ? 'Processing...' : 'Pay now'}
        </button>
      </div>
    </div>
  );
}
