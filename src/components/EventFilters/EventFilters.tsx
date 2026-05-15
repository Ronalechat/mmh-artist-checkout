import styles from './EventFilters.module.css';

export type EventFilterKey = 'upcoming' | 'month' | 'available';

const filters: Array<{ id: EventFilterKey; label: string }> = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'month', label: 'This month' },
  { id: 'available', label: 'Available seats' },
];

type EventFiltersProps = {
  activeFilter: EventFilterKey;
  hasSelectedDate: boolean;
  onSelect: (filter: EventFilterKey) => void;
};

export function EventFilters({ activeFilter, hasSelectedDate, onSelect }: EventFiltersProps) {
  return (
    <div className={styles.filters} aria-label="Event filters">
      {filters.map((filter) => (
        <button
          className={activeFilter === filter.id && !hasSelectedDate ? styles.activeFilter : undefined}
          key={filter.id}
          onClick={() => onSelect(filter.id)}
          type="button"
        >
          {filter.label}
        </button>
      ))}
    </div>
  );
}
