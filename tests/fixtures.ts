import type { AttendeeDetails, CheckoutRuntimeConfig, EventCheckoutConfig } from '../src/types';

export const sampleEvent: EventCheckoutConfig = {
  id: 'fantasy-life-drawing-2026-05-26',
  wpEventId: 'fantasy-life-drawing-2026-05-26',
  slug: 'fantasy-life-drawing',
  title: 'Fantasy Life Drawing',
  dateIso: '2026-05-26',
  date: '26 May 2026',
  time: '6:30pm',
  location: 'MMH Artist',
  capacity: 30,
  ticketSingle: 3500,
  ticketDouble: 6000,
};

export const sampleAttendee: AttendeeDetails = {
  name: 'Test Buyer',
  email: 'buyer@example.com',
  phone: '0400000000',
  notes: 'No notes',
};

export function createRuntimeConfig(overrides: Partial<CheckoutRuntimeConfig> = {}): CheckoutRuntimeConfig {
  return {
    supabaseUrl: 'https://example.supabase.co',
    supabaseAnonKey: 'anon-key',
    stripePublishableKey: 'pk_test_fake',
    functionsBaseUrl: 'https://example.supabase.co/functions/v1',
    currency: 'aud',
    events: [sampleEvent],
    ...overrides,
  };
}
