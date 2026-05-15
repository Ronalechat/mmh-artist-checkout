import type { EventCheckoutConfig } from '../../types';
import styles from './EventReviews.module.css';

export function EventReviews({ event }: { event: EventCheckoutConfig }) {
  if (!event.classBentoReviewsUrl) return null;

  return (
    <section className={styles.reviewsSection}>
      <div className={styles.reviewsHeader}>
        <div>
          <p className={styles.sectionLabel}>Reviews</p>
          <h2>{event.reviewsHeading}</h2>
          {event.reviewsIntro ? <p>{event.reviewsIntro}</p> : null}
        </div>
        {event.classBentoProfileUrl ? (
          <a
            className={styles.reviewLink}
            href={event.classBentoProfileUrl}
            rel="noreferrer"
            target="_blank"
          >
            See more reviews
          </a>
        ) : null}
      </div>
      <iframe
        className={styles.reviewsFrame}
        frameBorder="0"
        id="cbIframe"
        src={event.classBentoReviewsUrl}
        title="ClassBento reviews for MMH Artist"
      />
    </section>
  );
}
