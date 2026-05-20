export type TicketOption = 1 | 2;

export type EventCheckoutConfig = {
  id: string;
  wpEventId: string;
  slug?: string;
  title: string;
  eyebrow?: string;
  categoryTitle?: string;
  categorySlug?: string;
  categoryUrl?: string;
  overview?: string;
  moreDetailsTitle?: string;
  moreDetails?: string;
  whatToBring?: string[];
  whatYouGet?: string[];
  accessibility?: string;
  venueInfo?: string;
  cancellationPolicy?: string;
  description?: string;
  sessionTitle?: string;
  sessionDescription?: string;
  teacherTitle?: string;
  teacherDescription?: string;
  reviewsHeading?: string;
  reviewsIntro?: string;
  imageUrl?: string;
  images?: string[];
  classBentoReviewsUrl?: string;
  classBentoProfileUrl?: string;
  dateIso: string;
  date: string;
  time: string;
  location: string;
  capacity: number;
  ticketSingle: number;
  ticketDouble: number;
  includes?: string[];
  goodFor?: string[];
  notes?: string[];
};

export type CheckoutRuntimeConfig = {
  supabaseUrl: string;
  supabaseAnonKey: string;
  stripePublishableKey: string;
  functionsBaseUrl: string;
  restBaseUrl?: string;
  adminRestBaseUrl?: string;
  wpRestNonce?: string;
  configWarnings?: string[];
  currency: 'aud';
  events: EventCheckoutConfig[];
  categories?: EventCategorySummary[];
};

export type EventCategorySummary = {
  count: number;
  slug: string;
  title: string;
  url?: string;
};

export type EventsContentResponse = {
  categories?: EventCategorySummary[];
  events: EventCheckoutConfig[];
};

export type SingleEventResponse = {
  event: EventCheckoutConfig;
};

export type EventStatus = {
  eventId: string;
  capacity: number;
  manualBookedCount: number;
  paidTicketCount: number;
  pendingTicketCount: number;
  availableCount: number;
  status: 'available' | 'sold_out';
  label: string;
};

export type AdminEventStatus = {
  eventId: string;
  eventUuid: string;
  capacity: number;
  manualBookedCount: number;
  bookedTicketCount: number;
  pendingTicketCount: number;
  availableCount: number;
  status: 'available' | 'sold_out';
  label: string;
};

export type AdminBooking = {
  id: string;
  status: 'pending' | 'paid' | 'expired' | 'failed' | 'cancelled' | 'comped' | 'external';
  source: 'checkout' | 'coupon' | 'external' | 'manual';
  name: string;
  email: string;
  phone: string;
  notes: string;
  ticketCount: number;
  amount: number;
  originalAmount: number;
  discountAmount: number;
  couponCode: string;
  stripePaymentIntent: string;
  createdAt: string;
  reservationExpiresAt: string;
  confirmationEmailSentAt: string;
  reminderEmailSentAt: string;
  reviewEmailSentAt: string;
};

export type AdminEventBookingsResponse = {
  bookings: AdminBooking[];
  emailWarning?: string;
  status: AdminEventStatus;
};

export type AdminCoupon = {
  id: string;
  code: string;
  discountType: 'percent' | 'fixed' | 'comp';
  discountValue: number;
  eventUuid: string;
  maxUses: number | null;
  expiresAt: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AdminCouponsResponse = {
  coupons: AdminCoupon[];
};

export type AttendeeDetails = {
  name: string;
  email: string;
  phone: string;
  notes: string;
};

export type CheckoutStep = 'tickets' | 'details' | 'payment' | 'success';

declare global {
  interface Window {
    EventsCheckoutConfig?: CheckoutRuntimeConfig;
  }
}
