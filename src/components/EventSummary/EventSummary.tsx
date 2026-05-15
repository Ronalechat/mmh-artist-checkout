import { formatAud } from '../../lib/money';
import type { EventCheckoutConfig, EventStatus, TicketOption } from '../../types';
import styles from './EventSummary.module.css';

type EventSummaryProps = {
  amount: number;
  event: EventCheckoutConfig;
  status: EventStatus | null;
  ticketCount: TicketOption;
};

export function EventSummary({ amount, event, status, ticketCount }: EventSummaryProps) {
  return (
    <aside className={styles.summary}>
      <p className={styles.kicker}>Workshop booking</p>
      <h2>{event.title}</h2>
      <dl>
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
        <div>
          <dt>Availability</dt>
          <dd>{status?.label ?? `${event.capacity} seats`}</dd>
        </div>
      </dl>
      <div className={styles.total}>
        <span>
          {ticketCount} {ticketCount === 1 ? 'ticket' : 'tickets'}
        </span>
        <strong>{formatAud(amount)}</strong>
      </div>
    </aside>
  );
}
