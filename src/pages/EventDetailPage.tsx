import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { CheckoutFlow } from '../components/CheckoutFlow/CheckoutFlow';
import { ErrorState } from '../components/ErrorState/ErrorState';
import { EventGallery } from '../components/EventGallery/EventGallery';
import { EventReviews } from '../components/EventReviews/EventReviews';
import { LoadingState } from '../components/LoadingState/LoadingState';
import { SoldOutState } from '../components/SoldOutState/SoldOutState';
import { useCapacity } from '../hooks/useCapacity';
import { categoryPath, eventsPath, findEventBySlug } from '../lib/routes';
import { splitParagraphs } from '../lib/text';
import type { CheckoutRuntimeConfig, EventCheckoutConfig } from '../types';
import styles from '../App.module.css';

type EventDetailPageProps = {
  config: CheckoutRuntimeConfig;
};

export function EventDetailPage({ config }: EventDetailPageProps) {
  const { eventSlug } = useParams();
  const event = findEventBySlug(config.events, eventSlug ? decodeURIComponent(eventSlug) : '');

  if (!event) {
    return <Navigate to={eventsPath()} replace />;
  }

  return <EventDetailContent config={config} event={event} />;
}

function EventDetailContent({ config, event }: { config: CheckoutRuntimeConfig; event: EventCheckoutConfig }) {
  const navigate = useNavigate();
  const location = useLocation();
  const routeState = location.state as { fromCategorySlug?: string } | null;
  const capacity = useCapacity(config, event.wpEventId);
  const isSoldOut = capacity.status?.status === 'sold_out';
  const pendingCount = capacity.status?.pendingTicketCount ?? 0;
  const availableCount = capacity.status?.availableCount ?? event.capacity;
  const eventImages = event.images?.length ? event.images : [event.imageUrl].filter(Boolean) as string[];
  const overview = event.overview ?? event.description;
  const moreDetailsTitle = event.moreDetailsTitle ?? event.sessionTitle;
  const moreDetails = event.moreDetails ?? event.sessionDescription;
  const whatYouGet = event.whatYouGet ?? event.includes;
  const whatToBring = event.whatToBring ?? event.notes;

  function returnToPreviousListing() {
    if (routeState?.fromCategorySlug) {
      navigate(categoryPath(routeState.fromCategorySlug));
      return;
    }

    navigate(eventsPath());
  }

  return (
    <>
      <section className={styles.hero}>
        <EventGallery images={eventImages} />

        <div className={styles.heroContent}>
          <button className={styles.backButton} onClick={returnToPreviousListing} type="button">
            Back to workshops
          </button>
          {event.categorySlug && event.categoryTitle ? (
            <button className={styles.categoryLink} onClick={() => navigate(categoryPath(event.categorySlug as string))} type="button">
              {event.categoryTitle}
            </button>
          ) : (
            <p className={styles.kicker}>{event.eyebrow ?? 'MMH Artist Events'}</p>
          )}
          <h1>{event.title}</h1>
          {overview ? <p className={styles.intro}>{overview}</p> : null}
          <div className={styles.heroMeta} aria-label="Event details">
            <span>{event.date}</span>
            <span>{event.time}</span>
            <span>{event.location}</span>
          </div>
        </div>
      </section>

      <section className={styles.pageGrid}>
        <main className={styles.content}>
          <section className={styles.section}>
            <p className={styles.sectionLabel}>More details</p>
            {moreDetailsTitle ? <h2>{moreDetailsTitle}</h2> : null}
            {splitParagraphs(moreDetails).map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </section>

          <section className={styles.splitSection}>
            <div>
              <p className={styles.sectionLabel}>What you get</p>
              <ul className={styles.cleanList}>
                {(whatYouGet ?? []).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className={styles.sectionLabel}>Good for</p>
              <ul className={styles.cleanList}>
                {(event.goodFor ?? []).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </section>

          <section className={styles.section}>
            <p className={styles.sectionLabel}>Before you arrive</p>
            <div className={styles.noteGrid}>
              {(whatToBring ?? []).map((note) => (
                <article key={note}>
                  <p>{note}</p>
                </article>
              ))}
            </div>
          </section>

          {event.accessibility ? (
            <section className={styles.section}>
              <p className={styles.sectionLabel}>Accessibility</p>
              {splitParagraphs(event.accessibility).map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </section>
          ) : null}

          <section className={styles.section}>
            <p className={styles.sectionLabel}>Your teacher</p>
            {event.teacherTitle ? <h2>{event.teacherTitle}</h2> : null}
            {event.teacherDescription ? <p>{event.teacherDescription}</p> : null}
          </section>

          <EventReviews event={event} />
        </main>

        <aside className={styles.bookingPanel} aria-label="Booking panel">
          <div className={styles.panelHeader}>
            <p className={styles.sectionLabel}>Book this class</p>
            <strong>From $35</strong>
          </div>

          <dl className={styles.detailList}>
            <div>
              <dt>Date</dt>
              <dd>{event.date}</dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd>{event.time}</dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>{event.location}</dd>
            </div>
          </dl>

          <div className={styles.capacityBox}>
            {capacity.isLoading ? <LoadingState /> : null}
            {capacity.error ? <ErrorState message={capacity.error} onRetry={capacity.refresh} /> : null}
            {!capacity.isLoading && !capacity.error && isSoldOut ? <SoldOutState /> : null}
            {!capacity.isLoading && !capacity.error && !isSoldOut ? (
              <>
                <div className={styles.capacityNumbers}>
                  <span>{availableCount} seats available</span>
                </div>
                {pendingCount > 0 ? <p>A few seats may be held briefly while other guests finish checkout.</p> : null}
              </>
            ) : null}
          </div>

          <CheckoutFlow capacity={capacity} config={config} event={event} isSoldOut={isSoldOut} />

          <p className={styles.panelFootnote}>Secure card payment. Confirmation email is sent after payment is confirmed.</p>
        </aside>
      </section>
    </>
  );
}

