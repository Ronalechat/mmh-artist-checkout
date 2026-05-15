import { useEffect, useState } from 'react';
import { getEventStatus } from '../lib/api';
import type { CheckoutRuntimeConfig, EventStatus } from '../types';

type CapacityState = {
  status: EventStatus | null;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
};

export function useCapacity(config: CheckoutRuntimeConfig, eventId: string): CapacityState {
  const [status, setStatus] = useState<EventStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    setIsLoading(true);
    setError(null);

    try {
      const nextStatus = await getEventStatus(config, eventId);
      setStatus(nextStatus);
    } catch (capacityError) {
      setError(capacityError instanceof Error ? capacityError.message : 'Unable to load availability.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, [eventId]);

  return { status, isLoading, error, refresh };
}
