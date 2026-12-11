import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventCard } from '../components/EventCard';
import type { EventItem } from '../types';

function makeEvent(overrides: Partial<EventItem> = {}): EventItem {
  return {
    id: 1,
    eventCode: 'CONC-101',
    name: 'Neon Echoes Live',
    venue: 'Red Rocks Amphitheatre',
    category: 'concert',
    dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    ticketPrice: 95,
    seatsAvailable: 42,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides
  };
}

describe('EventCard', () => {
  it('renders event details and enables Book button for upcoming available events', async () => {
    const onBook = vi.fn();
    const event = makeEvent();
    render(<EventCard event={event} isAdmin={false} onBook={onBook} />);

    expect(screen.getByText('Neon Echoes Live')).toBeInTheDocument();
    expect(screen.getByText('CONC-101')).toBeInTheDocument();
    expect(screen.getByText(/Red Rocks Amphitheatre/)).toBeInTheDocument();
    expect(screen.getByText(/42 seats left/i)).toBeInTheDocument();

    const bookBtn = screen.getByRole('button', { name: /book/i });
    expect(bookBtn).toBeEnabled();

    await userEvent.click(bookBtn);
    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('disables Book button when event is sold out', () => {
    render(
      <EventCard
        event={makeEvent({ seatsAvailable: 0 })}
        isAdmin={false}
        onBook={vi.fn()}
      />
    );

    const bookBtn = screen.getByRole('button', { name: /sold out/i });
    expect(bookBtn).toBeDisabled();
  });

  it('disables Book button when event has already started', () => {
    const pastDate = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    render(
      <EventCard
        event={makeEvent({ dateTime: pastDate, seatsAvailable: 20 })}
        isAdmin={false}
        onBook={vi.fn()}
      />
    );

    const bookBtn = screen.getByRole('button', { name: /started|past/i });
    expect(bookBtn).toBeDisabled();
  });

  it('shows admin controls only when isAdmin is true', () => {
    const { rerender } = render(
      <EventCard event={makeEvent()} isAdmin={false} onBook={vi.fn()} />
    );
    expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();

    rerender(
      <EventCard
        event={makeEvent()}
        isAdmin={true}
        onBook={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onAddSeats={vi.fn()}
      />
    );
    expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add seats/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /delete/i })).toBeInTheDocument();
  });
});
