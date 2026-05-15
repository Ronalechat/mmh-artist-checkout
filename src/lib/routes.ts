import type { EventCheckoutConfig } from '../types';

const eventsBasePath = '/events';

export function eventsPath() {
  return `${eventsBasePath}/`;
}

export function categoryPath(categorySlug: string) {
  return `${eventsBasePath}/category/${encodeURIComponent(categorySlug)}/`;
}

export function eventPath(eventOrSlug: EventCheckoutConfig | string) {
  const slug = typeof eventOrSlug === 'string' ? eventOrSlug : getEventSlug(eventOrSlug);
  return `${eventsBasePath}/${encodeURIComponent(slug)}/`;
}

export function getEventSlug(event: EventCheckoutConfig) {
  return event.slug ?? event.wpEventId;
}

export function findEventBySlug(events: EventCheckoutConfig[], slug: string) {
  return events.find((event) => getEventSlug(event) === slug || event.wpEventId === slug);
}

