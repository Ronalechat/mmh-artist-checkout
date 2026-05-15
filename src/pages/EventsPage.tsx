import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EventCalendar } from '../components/EventCalendar/EventCalendar';
import { EventCard } from '../components/EventCard/EventCard';
import { EventFilters, type EventFilterKey } from '../components/EventFilters/EventFilters';
import { categoryPath, eventPath } from '../lib/routes';
import type { CheckoutRuntimeConfig } from '../types';
import styles from '../App.module.css';

type EventsPageProps = {
  config: CheckoutRuntimeConfig;
};

export function EventsPage({ config }: EventsPageProps) {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState<EventFilterKey>('upcoming');
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const firstEventDate = config.events[0]?.dateIso ?? '2026-05-01';
    return new Date(`${firstEventDate.slice(0, 7)}-01T12:00:00`);
  });
  const today = new Date();

  const filteredEvents = config.events.filter((candidate) => {
    const candidateDate = new Date(`${candidate.dateIso}T12:00:00`);
    const currentMonth = calendarMonth.getMonth();
    const currentYear = calendarMonth.getFullYear();
    const todayAtNoon = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);

    if (selectedDay !== null) {
      return (
        candidateDate.getDate() === selectedDay
        && candidateDate.getMonth() === currentMonth
        && candidateDate.getFullYear() === currentYear
      );
    }

    if (activeFilter === 'available') {
      return candidateDate >= todayAtNoon && candidate.capacity > 0;
    }

    if (activeFilter === 'month') {
      return candidateDate.getMonth() === currentMonth && candidateDate.getFullYear() === currentYear;
    }

    return candidateDate >= todayAtNoon;
  });

  function selectFilter(filter: EventFilterKey) {
    setActiveFilter(filter);
    setSelectedDay(null);
    if (filter === 'month') {
      setCalendarMonth(new Date(today.getFullYear(), today.getMonth(), 1, 12));
    }
  }

  function changeCalendarMonth(direction: -1 | 1) {
    setCalendarMonth((currentMonth) => new Date(currentMonth.getFullYear(), currentMonth.getMonth() + direction, 1, 12));
    setSelectedDay(null);
    if (activeFilter === 'month') return;
    setActiveFilter('month');
  }

  function selectCalendarDay(day: number) {
    if (isPastCalendarDay(day)) return;
    setSelectedDay(day);
  }

  function isPastCalendarDay(day: number) {
    const calendarDay = new Date(calendarMonth);
    calendarDay.setDate(day);
    const todayAtNoon = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);
    return calendarDay < todayAtNoon;
  }

  return (
    <section className={styles.listingPage}>
      <header className={styles.listingHeader}>
        <p className={styles.kicker}>MMH Artist workshops</p>
        <h1>Find a drawing session with a little theatre in it.</h1>
        <p>
          Small-group workshops for curious beginners, returning drawers, and anyone who wants a more imaginative studio night.
        </p>
      </header>

      <EventFilters activeFilter={activeFilter} hasSelectedDate={selectedDay !== null} onSelect={selectFilter} />

      <div className={styles.discoveryGrid}>
        <EventCalendar
          activeMonth={calendarMonth}
          events={config.events}
          isPastDay={isPastCalendarDay}
          onChangeMonth={changeCalendarMonth}
          onSelectDay={selectCalendarDay}
          selectedDay={selectedDay}
        />

        <div className={styles.eventList}>
          {filteredEvents.length > 0 ? filteredEvents.map((candidate) => (
            <EventCard
              config={config}
              event={candidate}
              key={candidate.wpEventId}
              onCategorySelect={(categorySlug) => navigate(categoryPath(categorySlug))}
              onOpen={(eventSlug) => navigate(eventPath(eventSlug))}
            />
          )) : (
            <div className={styles.emptyState}>
              <p>No workshops match this date yet.</p>
              <button onClick={() => selectFilter('upcoming')} type="button">Show upcoming</button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

