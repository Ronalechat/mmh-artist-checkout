import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPaymentIntent, getEventStatus } from '../src/lib/api';
import { createRuntimeConfig, sampleAttendee } from './fixtures';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe('checkout API client', () => {
  it('fails clearly when event availability is not configured', async () => {
    await expect(getEventStatus({ functionsBaseUrl: '' }, 'event-1')).rejects.toThrow(
      'Event availability is not configured yet.',
    );
  });

  it('requests event status with the expected event id', async () => {
    const fetchMock = vi.fn(async () => Response.json({ eventId: 'event-1', availableCount: 4 }));
    globalThis.fetch = fetchMock;

    await getEventStatus({ functionsBaseUrl: 'https://functions.example/v1' }, 'event-1');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toBe('https://functions.example/v1/event-status?eventId=event-1');
  });

  it('passes coupon and attendee details into reservation requests', async () => {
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

    await createPaymentIntent(createRuntimeConfig(), {
      eventId: 'fantasy-life-drawing-2026-05-26',
      ticketCount: 1,
      couponCode: 'MODELCOMP',
      attendee: sampleAttendee,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, options] = fetchMock.mock.calls[0];
    expect(options?.method).toBe('POST');
    expect(JSON.parse(String(options?.body))).toEqual({
      attendee: sampleAttendee,
      couponCode: 'MODELCOMP',
      eventId: 'fantasy-life-drawing-2026-05-26',
      ticketCount: 1,
    });
  });

  it('uses backend error messages when a reservation is rejected', async () => {
    globalThis.fetch = vi.fn(async () =>
      Response.json({ error: 'Not enough seats available' }, { status: 409 }),
    );

    await expect(
      createPaymentIntent(createRuntimeConfig(), {
        eventId: 'fantasy-life-drawing-2026-05-26',
        ticketCount: 2,
        attendee: sampleAttendee,
      }),
    ).rejects.toThrow('Not enough seats available');
  });
});
