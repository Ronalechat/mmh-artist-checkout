import type { AdminCouponsResponse, AdminEventBookingsResponse, CheckoutRuntimeConfig } from '../types';

type ExternalGuestPayload = {
  email: string;
  name: string;
  notes: string;
  phone: string;
  ticketCount: number;
};

type CouponPayload = {
  code: string;
  discountType: 'percent' | 'fixed' | 'comp';
  discountValue: string | number;
  eventId: string;
  expiresAt: string;
  maxUses: string | number;
};

function getAdminEndpoint(config: CheckoutRuntimeConfig, eventId: string, suffix: string) {
  if (!config.adminRestBaseUrl) {
    throw new Error('WordPress admin bookings endpoint is not configured.');
  }

  const baseUrl = config.adminRestBaseUrl.replace(/\/+$/, '');
  return `${baseUrl}/events/${encodeURIComponent(eventId)}/${suffix}`;
}

function getAdminBaseUrl(config: CheckoutRuntimeConfig) {
  if (!config.adminRestBaseUrl) {
    throw new Error('WordPress admin endpoint is not configured.');
  }

  return config.adminRestBaseUrl.replace(/\/+$/, '');
}

async function parseAdminResponse(response: Response) {
  const data = await response.json().catch(() => null) as { message?: string } | null;

  if (!response.ok) {
    throw new Error(data?.message ?? 'WordPress admin request failed.');
  }

  return data;
}

export async function fetchAdminEventBookings(
  config: CheckoutRuntimeConfig,
  eventId: string,
): Promise<AdminEventBookingsResponse> {
  const response = await fetch(getAdminEndpoint(config, eventId, 'bookings'), {
    headers: {
      'X-WP-Nonce': config.wpRestNonce ?? '',
    },
  });

  return parseAdminResponse(response) as Promise<AdminEventBookingsResponse>;
}

export async function addExternalGuest(
  config: CheckoutRuntimeConfig,
  eventId: string,
  payload: ExternalGuestPayload,
): Promise<AdminEventBookingsResponse> {
  const response = await fetch(getAdminEndpoint(config, eventId, 'external-guests'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-WP-Nonce': config.wpRestNonce ?? '',
    },
    body: JSON.stringify(payload),
  });

  return parseAdminResponse(response) as Promise<AdminEventBookingsResponse>;
}

export async function resendBookingConfirmation(
  config: CheckoutRuntimeConfig,
  bookingId: string,
  eventId: string,
): Promise<AdminEventBookingsResponse> {
  const response = await fetch(`${getAdminBaseUrl(config)}/bookings/${encodeURIComponent(bookingId)}/resend-confirmation`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-WP-Nonce': config.wpRestNonce ?? '',
    },
    body: JSON.stringify({ eventId }),
  });

  return parseAdminResponse(response) as Promise<AdminEventBookingsResponse>;
}

export async function fetchAdminCoupons(
  config: CheckoutRuntimeConfig,
  eventId: string,
): Promise<AdminCouponsResponse> {
  const url = new URL(`${getAdminBaseUrl(config)}/coupons`);
  if (eventId) url.searchParams.set('event_id', eventId);

  const response = await fetch(url, {
    headers: {
      'X-WP-Nonce': config.wpRestNonce ?? '',
    },
  });

  return parseAdminResponse(response) as Promise<AdminCouponsResponse>;
}

export async function createAdminCoupon(
  config: CheckoutRuntimeConfig,
  payload: CouponPayload,
): Promise<AdminCouponsResponse> {
  const response = await fetch(`${getAdminBaseUrl(config)}/coupons`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-WP-Nonce': config.wpRestNonce ?? '',
    },
    body: JSON.stringify(payload),
  });

  return parseAdminResponse(response) as Promise<AdminCouponsResponse>;
}

export async function updateAdminCoupon(
  config: CheckoutRuntimeConfig,
  couponId: string,
  payload: { active: boolean; eventId: string },
): Promise<AdminCouponsResponse> {
  const response = await fetch(`${getAdminBaseUrl(config)}/coupons/${encodeURIComponent(couponId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'X-WP-Nonce': config.wpRestNonce ?? '',
    },
    body: JSON.stringify(payload),
  });

  return parseAdminResponse(response) as Promise<AdminCouponsResponse>;
}
