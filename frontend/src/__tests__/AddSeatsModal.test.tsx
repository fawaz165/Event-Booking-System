import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AddSeatsModal } from '../components/AddSeatsModal';
import type { EventItem } from '../types';

const sampleEvent: EventItem = {
  id: 8,
  eventCode: 'CONC-08',
  name: 'Symphony Hall Night',
  venue: 'Symphony Hall',
  category: 'concert',
  dateTime: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
  ticketPrice: 80,
  seatsAvailable: 30,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

describe('AddSeatsModal', () => {
  it('allows clearing the seats input while editing, validates empty input, and submits new seat count', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(
      <AddSeatsModal
        event={sampleEvent}
        onConfirm={onConfirm}
        onClose={vi.fn()}
      />
    );

    const input = screen.getByLabelText(/seats to add/i) as HTMLInputElement;
    await userEvent.clear(input);
    expect(input.value).toBe('');

    await userEvent.click(screen.getByRole('button', { name: /^add seats$/i }));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByText(/whole number of at least 1/i)).toBeInTheDocument();

    await userEvent.type(input, '50');
    expect(input.value).toBe('50');

    await userEvent.click(screen.getByRole('button', { name: /^add seats$/i }));
    expect(onConfirm).toHaveBeenCalledWith(8, 50);
  });
});
