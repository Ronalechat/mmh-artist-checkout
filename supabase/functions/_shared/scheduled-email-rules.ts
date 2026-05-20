export type ScheduledEventRow = {
  id: string;
  event_date_iso: string;
  reminder_send_time: string | null;
  review_send_time: string | null;
  email_timezone: string | null;
};

export function getZonedParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-AU', {
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
    minute: '2-digit',
    month: '2-digit',
    timeZone,
    year: 'numeric',
  }).formatToParts(date);

  return Object.fromEntries(parts.map((part) => [part.type, part.value]));
}

export function zonedDate(date: Date, timeZone = 'Australia/Sydney') {
  const lookup = getZonedParts(date, timeZone);
  return `${lookup.year}-${lookup.month}-${lookup.day}`;
}

export function zonedTime(date: Date, timeZone = 'Australia/Sydney') {
  const lookup = getZonedParts(date, timeZone);
  return `${lookup.hour}:${lookup.minute}`;
}

export function addDays(dateIso: string, days: number) {
  const [year, month, day] = dateIso.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));

  return date.toISOString().slice(0, 10);
}

export function hasReached(sendTime: string | null, currentTime: string, fallback: string) {
  return currentTime >= (sendTime || fallback);
}

export function getReminderEventIds(events: ScheduledEventRow[], reminderDate: string, now: Date) {
  return events
    .filter((event) => {
      const timeZone = event.email_timezone || 'Australia/Sydney';
      return event.event_date_iso === reminderDate && hasReached(event.reminder_send_time, zonedTime(now, timeZone), '10:00');
    })
    .map((event) => event.id);
}

export function getReviewEventIds(events: ScheduledEventRow[], reviewDate: string, now: Date) {
  return events
    .filter((event) => {
      const timeZone = event.email_timezone || 'Australia/Sydney';
      return event.event_date_iso === reviewDate && hasReached(event.review_send_time, zonedTime(now, timeZone), '20:30');
    })
    .map((event) => event.id);
}
