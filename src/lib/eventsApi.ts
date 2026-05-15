import type { EventCategorySummary, EventsContentResponse, SingleEventResponse } from '../types';

function getRestBaseUrl(restBaseUrl: string) {
  return restBaseUrl.replace(/\/+$/, '');
}

export async function fetchEventsContent(
  restBaseUrl: string,
  options: { category?: string; signal?: AbortSignal } = {},
): Promise<EventsContentResponse> {
  const url = new URL(`${getRestBaseUrl(restBaseUrl)}/events`);
  if (options.category) {
    url.searchParams.set('category', options.category);
  }

  const response = await fetch(url, { signal: options.signal });

  if (!response.ok) {
    throw new Error('Unable to load events from WordPress.');
  }

  return response.json() as Promise<EventsContentResponse>;
}

export async function fetchEventBySlug(
  restBaseUrl: string,
  slug: string,
  signal?: AbortSignal,
): Promise<SingleEventResponse> {
  const response = await fetch(`${getRestBaseUrl(restBaseUrl)}/events/${encodeURIComponent(slug)}`, { signal });

  if (!response.ok) {
    throw new Error('Unable to load event from WordPress.');
  }

  return response.json() as Promise<SingleEventResponse>;
}

export async function fetchEventCategories(
  restBaseUrl: string,
  signal?: AbortSignal,
): Promise<{ categories: EventCategorySummary[] }> {
  const response = await fetch(`${getRestBaseUrl(restBaseUrl)}/categories`, { signal });

  if (!response.ok) {
    throw new Error('Unable to load event categories from WordPress.');
  }

  return response.json() as Promise<{ categories: EventCategorySummary[] }>;
}

