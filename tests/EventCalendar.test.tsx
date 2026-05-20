import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EventCalendar } from '../src/components/EventCalendar/EventCalendar';
import { sampleEvent } from './fixtures';

describe('EventCalendar', () => {
  it('disables past dates while leaving future non-event dates selectable', async () => {
    const user = userEvent.setup();
    const onSelectDay = vi.fn();

    render(
      <EventCalendar
        activeMonth={new Date(2026, 4, 1)}
        events={[sampleEvent]}
        isPastDay={(day) => day < 17}
        onChangeMonth={vi.fn()}
        onSelectDay={onSelectDay}
        selectedDay={26}
      />,
    );

    expect(screen.getByRole('button', { name: '16' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '17' })).not.toBeDisabled();
    expect(screen.getByRole('button', { name: '20' })).not.toBeDisabled();

    await user.click(screen.getByRole('button', { name: '20' }));
    expect(onSelectDay).toHaveBeenCalledWith(20);
  });

  it('supports month navigation controls', async () => {
    const user = userEvent.setup();
    const onChangeMonth = vi.fn();

    render(
      <EventCalendar
        activeMonth={new Date(2026, 4, 1)}
        events={[sampleEvent]}
        isPastDay={() => false}
        onChangeMonth={onChangeMonth}
        onSelectDay={vi.fn()}
        selectedDay={null}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Previous month' }));
    await user.click(screen.getByRole('button', { name: 'Next month' }));

    expect(onChangeMonth).toHaveBeenNthCalledWith(1, -1);
    expect(onChangeMonth).toHaveBeenNthCalledWith(2, 1);
  });
});
