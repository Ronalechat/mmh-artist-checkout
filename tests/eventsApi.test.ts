import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchEventBySlug, fetchEventCategories, fetchEventsContent } from '../src/lib/eventsApi';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe('WordPress events API client', () => {
  it('normalizes trailing slashes and sends category filters to WordPress', async () => {
    const fetchMock = vi.fn(async () => Response.json({ events: [], categories: [] }));
    globalThis.fetch = fetchMock;

    await fetchEventsContent('https://mmhartist.com/wp-json/mmh-events/v1///', {
      category: 'world-weaver-workshops',
    });

    expect(String(fetchMock.mock.calls[0][0])).toBe(
      'https://mmhartist.com/wp-json/mmh-events/v1/events?category=world-weaver-workshops',
    );
  });

  it('encodes event slugs so detail routes cannot break the API path', async () => {
    const fetchMock = vi.fn(async () => Response.json({ event: null }));
    globalThis.fetch = fetchMock;

    await fetchEventBySlug('https://mmhartist.com/wp-json/mmh-events/v1', 'costume/workshop');

    expect(String(fetchMock.mock.calls[0][0])).toBe(
      'https://mmhartist.com/wp-json/mmh-events/v1/events/costume%2Fworkshop',
    );
  });

  it('throws a useful error when WordPress category loading fails', async () => {
    globalThis.fetch = vi.fn(async () => Response.json({ message: 'Nope' }, { status: 500 }));

    await expect(fetchEventCategories('https://mmhartist.com/wp-json/mmh-events/v1')).rejects.toThrow(
      'Unable to load event categories from WordPress.',
    );
  });
});
