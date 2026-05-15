import type { EventCheckoutConfig } from '../../types';
import styles from './EventCalendar.module.css';

type EventCalendarProps = {
  activeMonth: Date;
  events: EventCheckoutConfig[];
  isPastDay: (day: number) => boolean;
  onChangeMonth: (direction: -1 | 1) => void;
  onSelectDay: (day: number) => void;
  selectedDay: number | null;
};

export function EventCalendar({ activeMonth, events, isPastDay, onChangeMonth, onSelectDay, selectedDay }: EventCalendarProps) {
  const month = activeMonth.getMonth();
  const year = activeMonth.getFullYear();
  const monthLabel = activeMonth.toLocaleDateString('en-AU', { month: 'long', year: 'numeric' });
  const firstDay = new Date(year, month, 1);
  const leadingBlankDays = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const visibleMonthEvents = events.filter((event) => {
    const eventDate = new Date(`${event.dateIso}T12:00:00`);
    return eventDate.getMonth() === month && eventDate.getFullYear() === year;
  });
  const eventDays = new Set(visibleMonthEvents.map((event) => new Date(`${event.dateIso}T12:00:00`).getDate()));

  return (
    <aside className={styles.calendarPanel} aria-label="Event calendar">
      <div className={styles.calendarHeader}>
        <button aria-label="Previous month" onClick={() => onChangeMonth(-1)} type="button">Prev</button>
        <span>{monthLabel}</span>
        <button aria-label="Next month" onClick={() => onChangeMonth(1)} type="button">Next</button>
        <strong>{visibleMonthEvents.length} events</strong>
      </div>
      <div className={styles.calendarGrid}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day) => (
          <span className={styles.calendarDay} key={day}>{day}</span>
        ))}
        {Array.from({ length: leadingBlankDays }, (_, index) => (
          <span aria-hidden="true" className={styles.blankCell} key={`blank-${index}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, index) => index + 1).map((day) => {
          const isEventDay = eventDays.has(day);
          const isDisabled = isPastDay(day);

          return (
            <button
              aria-pressed={selectedDay === day}
              className={selectedDay === day ? styles.selectedDate : isEventDay ? styles.eventDateCell : styles.dateCell}
              disabled={isDisabled}
              key={day}
              onClick={() => onSelectDay(day)}
              type="button"
            >
              {day}
            </button>
          );
        })}
      </div>
      <p>Choose a date to filter workshops. Highlighted dates have events.</p>
    </aside>
  );
}
