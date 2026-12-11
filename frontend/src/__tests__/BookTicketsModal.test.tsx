import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BookTicketsModal } from '../components/BookTicketsModal';
import type { EventItem } from '../types';

const sampleEvent: EventItem = {
  id: 5,
  eventCode: 'THTR-05',
  name: 'The Glass Horizon',
  venue: 'Lyric Theatre',
  category: 'theatre',
  dateTime: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
  ticketPrice: 72,
  seatsAvailable: 5,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

describe('BookTicketsModal', () => {
  it('updates total price as ticket count changes and submits booking', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();
    render(
      <BookTicketsModal
        event={sampleEvent}
        onConfirm={onConfirm}
        onClose={onClose}
      />
    );

    expect(screen.getByTestId('booking-total')).toHaveTextContent('$72.00');

    const plusBtn = screen.getByRole('button', { name: /increase tickets/i });
    await userEvent.click(plusBtn);
    await userEvent.click(plusBtn);

    expect(screen.getByTestId('booking-total')).toHaveTextContent('$216.00');

    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(onConfirm).toHaveBeenCalledWith(5, 3);
  });

  it('allows clearing the ticket input temporarily while typing and validates empty submission', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(
      <BookTicketsModal
        event={sampleEvent}
        onConfirm={onConfirm}
        onClose={vi.fn()}
      />
    );

    const input = screen.getByLabelText(/number of tickets/i) as HTMLInputElement;
    await userEvent.clear(input);
    expect(input.value).toBe('');

    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByText(/between 1 and 5/i)).toBeInTheDocument();

    await userEvent.type(input, '4');
    expect(input.value).toBe('4');
    expect(screen.getByTestId('booking-total')).toHaveTextContent('$288.00');

    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(onConfirm).toHaveBeenCalledWith(5, 4);
  });
});
