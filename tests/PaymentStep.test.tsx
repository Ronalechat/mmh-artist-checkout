import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PaymentStep } from '../src/components/PaymentStep/PaymentStep';
import { createRuntimeConfig, sampleAttendee, sampleEvent } from './fixtures';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe('PaymentStep', () => {
  it('blocks payment when Stripe publishable key is missing', () => {
    render(
      <PaymentStep
        attendee={sampleAttendee}
        config={createRuntimeConfig({ stripePublishableKey: '' })}
        event={sampleEvent}
        onBack={vi.fn()}
        onSuccess={vi.fn()}
        stripePromise={Promise.resolve(null)}
        ticketCount={1}
      />,
    );

    expect(screen.getByText('Payment setup needed')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reserve seats' })).not.toBeInTheDocument();
  });

  it('sends coupon codes during reservation and completes comped bookings without Stripe', async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    const fetchMock = vi.fn(async () =>
      Response.json({
        amount: 0,
        availableCount: 29,
        bookingId: 'booking-1',
        bookingStatus: 'comped',
        couponCode: 'MODELCOMP',
        currency: 'aud',
        discountAmount: 3500,
        originalAmount: 3500,
        paymentRequired: false,
      }),
    );
    globalThis.fetch = fetchMock;

    render(
      <PaymentStep
        attendee={sampleAttendee}
        config={createRuntimeConfig()}
        event={sampleEvent}
        onBack={vi.fn()}
        onSuccess={onSuccess}
        stripePromise={Promise.resolve(null)}
        ticketCount={1}
      />,
    );

    await user.type(screen.getByLabelText('Coupon or comp code'), 'MODELCOMP');
    await user.click(screen.getByRole('button', { name: 'Reserve seats' }));

    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toMatchObject({
      couponCode: 'MODELCOMP',
      eventId: sampleEvent.wpEventId,
      ticketCount: 1,
    });
  });

  it('shows backend reservation errors so capacity failures are visible', async () => {
    const user = userEvent.setup();
    globalThis.fetch = vi.fn(async () =>
      Response.json({ error: 'Not enough seats available' }, { status: 409 }),
    );

    render(
      <PaymentStep
        attendee={sampleAttendee}
        config={createRuntimeConfig()}
        event={sampleEvent}
        onBack={vi.fn()}
        onSuccess={vi.fn()}
        stripePromise={Promise.resolve(null)}
        ticketCount={2}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Reserve seats' }));

    expect(await screen.findByText('Not enough seats available')).toBeInTheDocument();
  });
});
