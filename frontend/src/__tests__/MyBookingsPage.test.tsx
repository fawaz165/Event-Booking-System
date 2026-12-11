import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MyBookingsPage } from '../pages/MyBookingsPage';
import type { BookingWithEvent } from '../types';

const futureIso = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
const pastIso = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();

const sampleBookings: BookingWithEvent[] = [
  {
    id: 10,
    userId: 1,
    eventId: 1,
    tickets: 2,
    totalPrice: 179,
    status: 'confirmed',
    bookedAt: new Date().toISOString(),
    cancelledAt: null,
    event: {
      id: 1,
      eventCode: 'CONC-01',
      name: 'Future Symphony',
      venue: 'Beacon Theatre',
      category: 'concert',
      dateTime: futureIso,
      ticketPrice: 89.5
    }
  },
  {
    id: 11,
    userId: 1,
    eventId: 2,
    tickets: 1,
    totalPrice: 50,
    status: 'cancelled',
    bookedAt: new Date().toISOString(),
    cancelledAt: new Date().toISOString(),
    event: {
      id: 2,
      eventCode: 'CONF-02',
      name: 'Cancelled Conf',
      venue: 'Expo Center',
      category: 'conference',
      dateTime: futureIso,
      ticketPrice: 50
    }
  },
  {
    id: 12,
    userId: 1,
    eventId: 3,
    tickets: 3,
    totalPrice: 120,
    status: 'confirmed',
    bookedAt: new Date().toISOString(),
    cancelledAt: null,
    event: {
      id: 3,
      eventCode: 'OLD-03',
      name: 'Past Show',
      venue: 'Arena',
      category: 'sports',
      dateTime: pastIso,
      ticketPrice: 40
    }
  }
];

describe('MyBookingsPage', () => {
  it('shows Cancel button only for confirmed upcoming bookings and triggers cancellation', async () => {
    const onCancel = vi.fn().mockResolvedValue(undefined);
    render(
      <MyBookingsPage
        bookings={sampleBookings}
        loading={false}
        onCancelBooking={onCancel}
      />
    );

    expect(screen.getByText('Future Symphony')).toBeInTheDocument();
    expect(screen.getByText('Cancelled Conf')).toBeInTheDocument();
    expect(screen.getByText('Past Show')).toBeInTheDocument();

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);

    await userEvent.click(cancelButtons[0]);
    expect(onCancel).toHaveBeenCalledWith(10);
  });
});
