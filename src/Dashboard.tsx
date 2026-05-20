import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  addExternalGuest,
  createAdminCoupon,
  fetchAdminCoupons,
  fetchAdminEventBookings,
  resendBookingConfirmation,
  updateAdminCoupon,
} from './lib/adminApi';
import { getRuntimeConfig } from './lib/config';
import { formatAud } from './lib/money';
import type { AdminBooking, AdminCoupon, AdminEventBookingsResponse } from './types';
import styles from './Dashboard.module.css';

type GuestFormState = {
  email: string;
  name: string;
  notes: string;
  phone: string;
  ticketCount: number;
};

type CouponFormState = {
  code: string;
  discountType: 'percent' | 'fixed' | 'comp';
  discountValue: string;
  expiresAt: string;
  maxUses: string;
  scope: 'event' | 'global';
};

const emptyGuestForm: GuestFormState = {
  email: '',
  name: '',
  notes: '',
  phone: '',
  ticketCount: 1,
};

const emptyCouponForm: CouponFormState = {
  code: '',
  discountType: 'percent',
  discountValue: '',
  expiresAt: '',
  maxUses: '',
  scope: 'event',
};

export function Dashboard() {
  const config = getRuntimeConfig();
  const [activeEventId, setActiveEventId] = useState(config.events[0]?.wpEventId ?? '');
  const [adminData, setAdminData] = useState<AdminEventBookingsResponse | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponForm, setCouponForm] = useState<CouponFormState>(emptyCouponForm);
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [guestForm, setGuestForm] = useState<GuestFormState>(emptyGuestForm);
  const [isAddingGuest, setIsAddingGuest] = useState(false);
  const [isCreatingCoupon, setIsCreatingCoupon] = useState(false);
  const [isLoadingCoupons, setIsLoadingCoupons] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [resendingBookingId, setResendingBookingId] = useState<string | null>(null);
  const [updatingCouponId, setUpdatingCouponId] = useState<string | null>(null);
  const event = config.events.find((candidate) => candidate.wpEventId === activeEventId) ?? config.events[0];
  const hasAdminEndpoint = Boolean(config.adminRestBaseUrl && config.wpRestNonce);

  const metrics = useMemo(() => {
    const bookings = adminData?.bookings ?? [];
    const paidRevenue = bookings.reduce((total, booking) => {
      return booking.status === 'paid' ? total + booking.amount : total;
    }, 0);
    const externalSeats = bookings.reduce((total, booking) => {
      return booking.status === 'external' ? total + booking.ticketCount : total;
    }, 0);
    const compedSeats = bookings.reduce((total, booking) => {
      return booking.status === 'comped' ? total + booking.ticketCount : total;
    }, 0);

    return {
      compedSeats,
      externalSeats,
      paidRevenue,
    };
  }, [adminData?.bookings]);

  async function refreshAdminData() {
    if (!event || !hasAdminEndpoint) return;

    setIsLoading(true);
    setError(null);

    try {
      const nextData = await fetchAdminEventBookings(config, event.wpEventId);
      setAdminData(nextData);
    } catch (adminError) {
      setError(adminError instanceof Error ? adminError.message : 'Unable to load admin bookings.');
    } finally {
      setIsLoading(false);
    }
  }

  async function refreshCoupons() {
    if (!event || !hasAdminEndpoint) return;

    setIsLoadingCoupons(true);
    setCouponError(null);

    try {
      const nextData = await fetchAdminCoupons(config, event.wpEventId);
      setCoupons(nextData.coupons);
    } catch (adminError) {
      setCouponError(adminError instanceof Error ? adminError.message : 'Unable to load coupons.');
    } finally {
      setIsLoadingCoupons(false);
    }
  }

  async function submitExternalGuest(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    if (!event || !guestForm.name.trim()) return;

    setIsAddingGuest(true);
    setError(null);

    try {
      const nextData = await addExternalGuest(config, event.wpEventId, {
        ...guestForm,
        name: guestForm.name.trim(),
        email: guestForm.email.trim(),
        phone: guestForm.phone.trim(),
        notes: guestForm.notes.trim(),
      });
      setAdminData(nextData);
      setGuestForm(emptyGuestForm);
      if (nextData.emailWarning) {
        setError(nextData.emailWarning);
      }
    } catch (adminError) {
      setError(adminError instanceof Error ? adminError.message : 'Unable to add external guest.');
    } finally {
      setIsAddingGuest(false);
    }
  }

  async function submitCoupon(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    if (!event || !couponForm.code.trim()) return;

    setIsCreatingCoupon(true);
    setCouponError(null);

    try {
      const nextData = await createAdminCoupon(config, {
        code: couponForm.code.trim(),
        discountType: couponForm.discountType,
        discountValue: couponForm.discountType === 'comp' ? 0 : couponForm.discountValue,
        eventId: couponForm.scope === 'event' ? event.wpEventId : '',
        expiresAt: couponForm.expiresAt,
        maxUses: couponForm.maxUses,
      });
      setCoupons(nextData.coupons);
      setCouponForm(emptyCouponForm);
    } catch (adminError) {
      setCouponError(adminError instanceof Error ? adminError.message : 'Unable to create coupon.');
    } finally {
      setIsCreatingCoupon(false);
    }
  }

  async function toggleCoupon(coupon: AdminCoupon) {
    if (!event) return;

    setUpdatingCouponId(coupon.id);
    setCouponError(null);

    try {
      const nextData = await updateAdminCoupon(config, coupon.id, {
        active: !coupon.active,
        eventId: event.wpEventId,
      });
      setCoupons(nextData.coupons);
    } catch (adminError) {
      setCouponError(adminError instanceof Error ? adminError.message : 'Unable to update coupon.');
    } finally {
      setUpdatingCouponId(null);
    }
  }

  async function resendConfirmation(booking: AdminBooking) {
    if (!event) return;

    setResendingBookingId(booking.id);
    setError(null);

    try {
      const nextData = await resendBookingConfirmation(config, booking.id, event.wpEventId);
      setAdminData(nextData);
    } catch (adminError) {
      setError(adminError instanceof Error ? adminError.message : 'Unable to resend confirmation email.');
    } finally {
      setResendingBookingId(null);
    }
  }

  useEffect(() => {
    setAdminData(null);
    setCoupons([]);
    setCouponForm(emptyCouponForm);
    setGuestForm(emptyGuestForm);
    void refreshAdminData();
    void refreshCoupons();
  }, [activeEventId, hasAdminEndpoint]);

  if (!event) {
    return (
      <div className={styles.dashboard}>
        <section className={styles.eventPanel}>
          <h1>Events Checkout</h1>
          <p className={styles.muted}>No events are available yet.</p>
        </section>
      </div>
    );
  }

  const status = adminData?.status;
  const bookings = adminData?.bookings ?? [];
  const bookedCount = status?.bookedTicketCount ?? 0;
  const pendingCount = status?.pendingTicketCount ?? 0;
  const availableCount = status?.availableCount ?? event.capacity;

  return (
    <div className={styles.dashboard}>
      <header className={styles.header}>
        <div>
          <p>MMH Artist</p>
          <h1>Events Checkout</h1>
        </div>
        <div className={styles.headerActions}>
          <label>
            <span>Event</span>
            <select onChange={(selectEvent) => setActiveEventId(selectEvent.target.value)} value={event.wpEventId}>
              {config.events.map((candidate) => (
                <option key={candidate.wpEventId} value={candidate.wpEventId}>
                  {candidate.title}
                </option>
              ))}
            </select>
          </label>
          <button disabled={!hasAdminEndpoint || isLoading} onClick={refreshAdminData} type="button">
            {isLoading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </header>

      {!hasAdminEndpoint ? (
        <section className={styles.setupPanel}>
          <span className={styles.label}>Admin setup needed</span>
          <h2>Bookings and guest controls need the WordPress admin endpoint.</h2>
          <p>
            This view is ready to run inside WordPress admin once the plugin is installed and the server-side Supabase
            constants are configured. Local Vite preview can show the layout, but it cannot access private booking rows.
          </p>
        </section>
      ) : null}

      <section className={styles.eventPanel}>
        <div className={styles.eventTopline}>
          <div>
            <span className={styles.label}>Current event</span>
            <h2>{event.title}</h2>
            <p>
              {event.date} · {event.time} · {event.location}
            </p>
          </div>
          <strong className={status?.status === 'sold_out' ? styles.soldOutBadge : styles.statusBadge}>
            {status?.status === 'sold_out' ? 'Sold out' : 'On sale'}
          </strong>
        </div>

        {isLoading ? <p className={styles.muted}>Loading event bookings...</p> : null}
        {error ? (
          <div className={styles.error}>
            <span>{error}</span>
            <button onClick={refreshAdminData} type="button">
              Retry
            </button>
          </div>
        ) : null}

        <div className={styles.summaryLine}>
          <strong>{availableCount} seats available</strong>
          <span>
            {bookedCount} booked · {pendingCount} pending
          </span>
        </div>
        <div className={styles.metrics}>
          <div>
            <span className={styles.label}>Booked seats</span>
            <strong>{bookedCount}</strong>
          </div>
          <div>
            <span className={styles.label}>External guests</span>
            <strong>{metrics.externalSeats}</strong>
          </div>
          <div>
            <span className={styles.label}>Comped seats</span>
            <strong>{metrics.compedSeats}</strong>
          </div>
          <div>
            <span className={styles.label}>Paid revenue</span>
            <strong>{formatAud(metrics.paidRevenue)}</strong>
          </div>
        </div>
      </section>

      <section className={styles.operatorPanel}>
        <form className={styles.guestForm} onSubmit={submitExternalGuest}>
          <div>
            <span className={styles.label}>External guest</span>
            <h2>Add someone to the event list</h2>
            <p>Use this for models, collaborators, special guests, or people booked outside the checkout.</p>
          </div>
          <label>
            <span>Name</span>
            <input
              onChange={(inputEvent) => setGuestForm((current) => ({ ...current, name: inputEvent.target.value }))}
              required
              type="text"
              value={guestForm.name}
            />
          </label>
          <div className={styles.formGrid}>
            <label>
              <span>Email</span>
              <input
                onChange={(inputEvent) => setGuestForm((current) => ({ ...current, email: inputEvent.target.value }))}
                required
                type="email"
                value={guestForm.email}
              />
            </label>
            <label>
              <span>Phone</span>
              <input
                onChange={(inputEvent) => setGuestForm((current) => ({ ...current, phone: inputEvent.target.value }))}
                required
                type="tel"
                value={guestForm.phone}
              />
            </label>
          </div>
          <label>
            <span>Seats</span>
            <select
              onChange={(selectEvent) => setGuestForm((current) => ({ ...current, ticketCount: Number(selectEvent.target.value) }))}
              value={guestForm.ticketCount}
            >
              <option value={1}>1 seat</option>
              <option value={2}>2 seats</option>
            </select>
          </label>
          <label>
            <span>Notes</span>
            <textarea
              onChange={(inputEvent) => setGuestForm((current) => ({ ...current, notes: inputEvent.target.value }))}
              required
              rows={4}
              value={guestForm.notes}
            />
          </label>
          <button disabled={!hasAdminEndpoint || isAddingGuest} type="submit">
            {isAddingGuest ? 'Adding...' : 'Add guest'}
          </button>
        </form>

        <div className={styles.tableShell}>
          <div className={styles.tableHeader}>
            <span>Guest list</span>
            <strong>{bookings.length} rows</strong>
          </div>
          {bookings.length > 0 ? (
            <div className={styles.bookingRows}>
              {bookings.map((booking) => (
                <BookingRow
                  booking={booking}
                  isResending={resendingBookingId === booking.id}
                  key={booking.id}
                  onResend={() => {
                    void resendConfirmation(booking);
                  }}
                />
              ))}
            </div>
          ) : (
            <p>No bookings are loaded for this event yet.</p>
          )}
        </div>
      </section>

      <section className={styles.operatorPanel}>
        <form className={styles.guestForm} onSubmit={submitCoupon}>
          <div>
            <span className={styles.label}>Coupons</span>
            <h2>Create a discount or comp code</h2>
            <p>Codes can apply to the selected event only, or be global across events.</p>
          </div>
          <label>
            <span>Code</span>
            <input
              autoCapitalize="characters"
              onChange={(inputEvent) => setCouponForm((current) => ({ ...current, code: inputEvent.target.value }))}
              required
              type="text"
              value={couponForm.code}
            />
          </label>
          <div className={styles.formGrid}>
            <label>
              <span>Type</span>
              <select
                onChange={(selectEvent) => {
                  const discountType = selectEvent.target.value as CouponFormState['discountType'];
                  setCouponForm((current) => ({
                    ...current,
                    discountType,
                    discountValue: discountType === 'comp' ? '' : current.discountValue,
                  }));
                }}
                value={couponForm.discountType}
              >
                <option value="percent">Percent off</option>
                <option value="fixed">Fixed AUD off</option>
                <option value="comp">Complimentary</option>
              </select>
            </label>
            <label>
              <span>{couponForm.discountType === 'percent' ? 'Percent' : 'Amount'}</span>
              <input
                disabled={couponForm.discountType === 'comp'}
                min="0"
                onChange={(inputEvent) => setCouponForm((current) => ({ ...current, discountValue: inputEvent.target.value }))}
                required={couponForm.discountType !== 'comp'}
                step={couponForm.discountType === 'fixed' ? '0.01' : '1'}
                type="number"
                value={couponForm.discountValue}
              />
            </label>
          </div>
          <div className={styles.formGrid}>
            <label>
              <span>Scope</span>
              <select
                onChange={(selectEvent) => setCouponForm((current) => ({ ...current, scope: selectEvent.target.value as CouponFormState['scope'] }))}
                value={couponForm.scope}
              >
                <option value="event">This event only</option>
                <option value="global">All events</option>
              </select>
            </label>
            <label>
              <span>Max uses</span>
              <input
                min="1"
                onChange={(inputEvent) => setCouponForm((current) => ({ ...current, maxUses: inputEvent.target.value }))}
                placeholder="Optional"
                type="number"
                value={couponForm.maxUses}
              />
            </label>
          </div>
          <label>
            <span>Expiry date</span>
            <input
              onChange={(inputEvent) => setCouponForm((current) => ({ ...current, expiresAt: inputEvent.target.value }))}
              type="date"
              value={couponForm.expiresAt}
            />
          </label>
          {couponError ? <p className={styles.formError}>{couponError}</p> : null}
          <button disabled={!hasAdminEndpoint || isCreatingCoupon} type="submit">
            {isCreatingCoupon ? 'Creating...' : 'Create code'}
          </button>
        </form>

        <div className={styles.tableShell}>
          <div className={styles.tableHeader}>
            <span>Active context codes</span>
            <strong>{isLoadingCoupons ? 'Loading...' : `${coupons.length} rows`}</strong>
          </div>
          {coupons.length > 0 ? (
            <div className={styles.bookingRows}>
              {coupons.map((coupon) => (
                <CouponRow
                  coupon={coupon}
                  isUpdating={updatingCouponId === coupon.id}
                  key={coupon.id}
                  onToggle={() => {
                    void toggleCoupon(coupon);
                  }}
                />
              ))}
            </div>
          ) : (
            <p>No coupons are loaded for this event yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}

function BookingRow({
  booking,
  isResending,
  onResend,
}: {
  booking: AdminBooking;
  isResending: boolean;
  onResend: () => void;
}) {
  const canResend = Boolean(booking.email) && ['paid', 'comped', 'external'].includes(booking.status);

  return (
    <article className={styles.bookingRow}>
      <div>
        <strong>{booking.name}</strong>
        <span>{booking.email || booking.phone || 'No contact details'}</span>
      </div>
      <div>
        <span>{booking.ticketCount} seat{booking.ticketCount === 1 ? '' : 's'}</span>
        <strong>{booking.status}</strong>
      </div>
      <div>
        <span>{booking.source}</span>
        <strong>{booking.amount > 0 ? formatAud(booking.amount) : 'No charge'}</strong>
      </div>
      <button disabled={!canResend || isResending} onClick={onResend} type="button">
        {isResending ? 'Sending...' : 'Resend'}
      </button>
    </article>
  );
}

function CouponRow({
  coupon,
  isUpdating,
  onToggle,
}: {
  coupon: AdminCoupon;
  isUpdating: boolean;
  onToggle: () => void;
}) {
  return (
    <article className={styles.couponRow}>
      <div>
        <strong>{coupon.code}</strong>
        <span>{formatCouponDiscount(coupon)}</span>
      </div>
      <div>
        <span>{coupon.maxUses ? `${coupon.maxUses} max uses` : 'Unlimited uses'}</span>
        <strong>{coupon.eventUuid ? 'Event only' : 'Global'}</strong>
      </div>
      <div>
        <span>{coupon.expiresAt ? `Expires ${new Date(coupon.expiresAt).toLocaleDateString('en-AU')}` : 'No expiry'}</span>
        <strong>{coupon.active ? 'Active' : 'Inactive'}</strong>
      </div>
      <button disabled={isUpdating} onClick={onToggle} type="button">
        {coupon.active ? 'Disable' : 'Enable'}
      </button>
    </article>
  );
}

function formatCouponDiscount(coupon: AdminCoupon) {
  if (coupon.discountType === 'comp') {
    return 'Complimentary booking';
  }

  if (coupon.discountType === 'percent') {
    return `${coupon.discountValue}% off`;
  }

  return `${formatAud(coupon.discountValue)} off`;
}
