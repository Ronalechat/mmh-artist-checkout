import type { AttendeeDetails } from '../../types';
import styles from './AttendeeForm.module.css';

type AttendeeFormProps = {
  attendee: AttendeeDetails;
  onBack: () => void;
  onChange: (attendee: AttendeeDetails) => void;
  onContinue: () => void;
};

export function AttendeeForm({ attendee, onBack, onChange, onContinue }: AttendeeFormProps) {
  const canContinue = attendee.name.trim() && attendee.email.trim() && attendee.phone.trim();

  return (
    <form
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault();
        onContinue();
      }}
    >
      <h3>Attendee details</h3>
      <label>
        Full name
        <input
          onChange={(event) => onChange({ ...attendee, name: event.target.value })}
          required
          type="text"
          value={attendee.name}
        />
      </label>
      <label>
        Email address
        <input
          onChange={(event) => onChange({ ...attendee, email: event.target.value })}
          required
          type="email"
          value={attendee.email}
        />
      </label>
      <label>
        Phone number
        <input
          onChange={(event) => onChange({ ...attendee, phone: event.target.value })}
          required
          type="tel"
          value={attendee.phone}
        />
      </label>
      <label>
        Special requirements / notes
        <textarea
          onChange={(event) => onChange({ ...attendee, notes: event.target.value })}
          rows={4}
          value={attendee.notes}
        />
      </label>
      <div className={styles.actions}>
        <button className={styles.secondaryButton} onClick={onBack} type="button">
          Back
        </button>
        <button className={styles.primaryButton} disabled={!canContinue} type="submit">
          Continue to payment
        </button>
      </div>
    </form>
  );
}
