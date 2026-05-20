import type { AttendeeDetails, EventStatus, TicketOption } from '../types';

type ApiConfig = {
  functionsBaseUrl: string;
};

export type CreatePaymentIntentResponse = {
  amount: number;
  availableCount: number;
  bookingId: string;
  bookingStatus: string;
  clientSecret?: string;
  couponCode: string | null;
  currency: string;
  discountAmount: number;
  originalAmount: number;
  paymentRequired: boolean;
};

export async function getEventStatus(
  config: ApiConfig,
  eventId: string,
): Promise<EventStatus> {
  if (!config.functionsBaseUrl) {
    throw new Error('Event availability is not configured yet.');
  }

  const url = new URL(`${config.functionsBaseUrl}/event-status`);
  url.searchParams.set('eventId', eventId);

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Unable to load event availability.');
  }

  return response.json() as Promise<EventStatus>;
}

export async function createPaymentIntent(
  config: ApiConfig,
  payload: {
    eventId: string;
    ticketCount: TicketOption;
    couponCode?: string;
    attendee: AttendeeDetails;
  },
): Promise<CreatePaymentIntentResponse> {
  if (!config.functionsBaseUrl) {
    throw new Error('Checkout is not configured yet.');
  }

  const response = await fetch(`${config.functionsBaseUrl}/create-payment-intent`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(data?.error ?? 'Unable to start payment.');
  }

  return response.json() as Promise<CreatePaymentIntentResponse>;
}
