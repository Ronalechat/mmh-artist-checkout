import {
  addDays,
  getReminderEventIds,
  getReviewEventIds,
  hasReached,
  zonedDate,
  zonedTime,
  type ScheduledEventRow,
} from './scheduled-email-rules.ts';

Deno.test('scheduled email rules use Sydney calendar dates by default', () => {
  const now = new Date('2026-05-17T23:30:00.000Z');

  if (zonedDate(now) !== '2026-05-18') {
    throw new Error('Expected Sydney date to roll into the next local day');
  }
});

Deno.test('scheduled email rules calculate adjacent ISO dates without local timezone drift', () => {
  if (addDays('2026-03-01', -1) !== '2026-02-28') {
    throw new Error('Expected addDays to handle month boundaries');
  }

  if (addDays('2026-12-31', 1) !== '2027-01-01') {
    throw new Error('Expected addDays to handle year boundaries');
  }
});

Deno.test('scheduled email rules only target reminders once the configured send time has arrived', () => {
  const events: ScheduledEventRow[] = [
    {
      id: 'ready',
      event_date_iso: '2026-05-18',
      reminder_send_time: '10:00',
      review_send_time: '20:30',
      email_timezone: 'Australia/Sydney',
    },
    {
      id: 'too-early',
      event_date_iso: '2026-05-18',
      reminder_send_time: '11:00',
      review_send_time: '20:30',
      email_timezone: 'Australia/Sydney',
    },
    {
      id: 'wrong-date',
      event_date_iso: '2026-05-19',
      reminder_send_time: '10:00',
      review_send_time: '20:30',
      email_timezone: 'Australia/Sydney',
    },
  ];

  const targets = getReminderEventIds(events, '2026-05-18', new Date('2026-05-18T00:15:00.000Z'));

  if (targets.length !== 1 || targets[0] !== 'ready') {
    throw new Error(`Expected only the ready reminder event, received ${targets.join(', ')}`);
  }
});

Deno.test('scheduled email rules use event timezone when selecting review emails', () => {
  const events: ScheduledEventRow[] = [
    {
      id: 'sydney-ready',
      event_date_iso: '2026-05-18',
      reminder_send_time: '10:00',
      review_send_time: '20:30',
      email_timezone: 'Australia/Sydney',
    },
    {
      id: 'perth-too-early',
      event_date_iso: '2026-05-18',
      reminder_send_time: '10:00',
      review_send_time: '20:30',
      email_timezone: 'Australia/Perth',
    },
  ];

  const targets = getReviewEventIds(events, '2026-05-18', new Date('2026-05-18T11:00:00.000Z'));

  if (targets.length !== 1 || targets[0] !== 'sydney-ready') {
    throw new Error(`Expected only the Sydney review event, received ${targets.join(', ')}`);
  }
});

Deno.test('scheduled email rules compare HH:mm values at the boundary', () => {
  if (hasReached('10:00', '09:59', '08:00')) {
    throw new Error('Expected 09:59 to be before 10:00');
  }

  if (!hasReached('10:00', '10:00', '08:00')) {
    throw new Error('Expected exact send time to be eligible');
  }

  if (zonedTime(new Date('2026-05-18T00:00:00.000Z')) !== '10:00') {
    throw new Error('Expected Sydney local time to be 10:00');
  }
});
