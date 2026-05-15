import { formatAud } from '../../lib/money';
import type { EventCheckoutConfig, TicketOption } from '../../types';
import styles from './TicketSelector.module.css';

type TicketSelectorProps = {
  event: EventCheckoutConfig;
  onContinue: () => void;
  onSelect: (ticketCount: TicketOption) => void;
  selected: TicketOption;
};

export function TicketSelector({ event, onContinue, onSelect, selected }: TicketSelectorProps) {
  return (
    <div className={styles.panel}>
      <h3>Select tickets</h3>
      <div className={styles.options}>
        <button
          className={selected === 1 ? styles.selectedOption : styles.option}
          onClick={() => onSelect(1)}
          type="button"
        >
          <span>One ticket</span>
          <strong>{formatAud(event.ticketSingle)}</strong>
        </button>
        <button
          className={selected === 2 ? styles.selectedOption : styles.option}
          onClick={() => onSelect(2)}
          type="button"
        >
          <span>Two tickets</span>
          <strong>{formatAud(event.ticketDouble)}</strong>
        </button>
      </div>
      <button className={styles.primaryButton} onClick={onContinue} type="button">
        Continue
      </button>
    </div>
  );
}
