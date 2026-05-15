import { useCapacity } from '../../hooks/useCapacity';
import type { CheckoutRuntimeConfig, EventCheckoutConfig } from '../../types';
import styles from './AvailabilityLabel.module.css';

type AvailabilityLabelProps = {
  config: CheckoutRuntimeConfig;
  event: EventCheckoutConfig;
};

export function AvailabilityLabel({ config, event }: AvailabilityLabelProps) {
  const capacity = useCapacity(config, event.wpEventId);

  if (capacity.isLoading) {
    return <span className={styles.availability}>Checking seats...</span>;
  }

  if (capacity.error || !capacity.status) {
    return <span className={styles.availability}>Availability pending</span>;
  }

  if (capacity.status.status === 'sold_out') {
    return <span className={styles.soldOut}>Sold out</span>;
  }

  return <span className={styles.availability}>{capacity.status.availableCount} seats available</span>;
}
