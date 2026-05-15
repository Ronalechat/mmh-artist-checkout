import type { KeyboardEvent } from 'react';
import { AvailabilityLabel } from '../AvailabilityLabel/AvailabilityLabel';
import type { CheckoutRuntimeConfig, EventCheckoutConfig } from '../../types';
import styles from './EventCard.module.css';

type EventCardProps = {
  config: CheckoutRuntimeConfig;
  event: EventCheckoutConfig;
  onCategorySelect?: (categorySlug: string) => void;
  onOpen: (eventId: string) => void;
};

export function EventCard({ config, event, onCategorySelect, onOpen }: EventCardProps) {
  const eventSlug = event.slug ?? event.wpEventId;

  function handleKeyDown(keyboardEvent: KeyboardEvent<HTMLElement>) {
    if (keyboardEvent.key === 'Enter' || keyboardEvent.key === ' ') {
      keyboardEvent.preventDefault();
      onOpen(eventSlug);
    }
  }

  return (
    <article
      className={styles.eventCard}
      onClick={() => onOpen(eventSlug)}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
    >
      <img alt="" src={event.imageUrl} />
      <div className={styles.eventCardBody}>
        <p className={styles.sectionLabel}>{event.eyebrow ?? 'Workshop'}</p>
        <h2>{event.title}</h2>
        <p>{event.overview ?? event.description}</p>
        <div className={styles.eventCardMeta}>
          <span>{event.date}</span>
          <span>{event.time}</span>
          <span>{event.location}</span>
          <AvailabilityLabel config={config} event={event} />
          {event.categoryTitle ? (
            <button
              className={styles.categoryBadge}
              onClick={(clickEvent) => {
                clickEvent.stopPropagation();
                if (event.categorySlug && onCategorySelect) {
                  onCategorySelect(event.categorySlug);
                }
              }}
              type="button"
            >
              {event.categoryTitle}
            </button>
          ) : null}
        </div>
        <button className={styles.viewButton} onClick={(clickEvent) => {
          clickEvent.stopPropagation();
          onOpen(eventSlug);
        }} type="button">
          View class
        </button>
      </div>
    </article>
  );
}
