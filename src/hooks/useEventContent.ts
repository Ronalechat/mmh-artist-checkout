import { useEffect, useMemo, useState } from 'react';
import { fetchEventsContent } from '../lib/eventsApi';
import type { CheckoutRuntimeConfig, EventCategorySummary, EventCheckoutConfig } from '../types';

type EventContentState = {
  categories: EventCategorySummary[];
  error: string | null;
  events: EventCheckoutConfig[];
  isLoading: boolean;
};

export function useEventContent(runtimeConfig: CheckoutRuntimeConfig) {
  const shouldLoadFromWordPress = Boolean(runtimeConfig.restBaseUrl);
  const [state, setState] = useState<EventContentState>(() => ({
    categories: runtimeConfig.categories ?? [],
    error: null,
    events: runtimeConfig.events,
    isLoading: shouldLoadFromWordPress,
  }));

  useEffect(() => {
    if (!runtimeConfig.restBaseUrl) {
      setState({
        categories: runtimeConfig.categories ?? [],
        error: null,
        events: runtimeConfig.events,
        isLoading: false,
      });
      return;
    }

    const abortController = new AbortController();

    setState((currentState) => ({
      ...currentState,
      error: null,
      isLoading: true,
    }));

    fetchEventsContent(runtimeConfig.restBaseUrl, { signal: abortController.signal })
      .then((content) => {
        if (abortController.signal.aborted) return;

        setState({
          categories: content.categories ?? [],
          error: null,
          events: content.events.length > 0 ? content.events : runtimeConfig.events,
          isLoading: false,
        });
      })
      .catch((error) => {
        if (abortController.signal.aborted) return;

        setState({
          categories: runtimeConfig.categories ?? [],
          error: error instanceof Error ? error.message : 'Unable to load events from WordPress.',
          events: runtimeConfig.events,
          isLoading: false,
        });
      });

    return () => abortController.abort();
  }, [runtimeConfig]);

  const config = useMemo<CheckoutRuntimeConfig>(() => ({
    ...runtimeConfig,
    categories: state.categories,
    events: state.events,
  }), [runtimeConfig, state.categories, state.events]);

  return {
    config,
    error: state.error,
    isLoading: state.isLoading,
  };
}

