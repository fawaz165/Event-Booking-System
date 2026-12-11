import { useState } from 'react';
import { Minus, Plus, Ticket, X } from 'lucide-react';
import type { EventItem } from '../types';

interface BookTicketsModalProps {
  event: EventItem;
  onConfirm: (eventId: number, tickets: number) => Promise<void>;
  onClose: () => void;
}

export function BookTicketsModal({ event, onConfirm, onClose }: BookTicketsModalProps) {
  const [ticketsInput, setTicketsInput] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const maxSeats = event.seatsAvailable;
  const trimmed = ticketsInput.trim();
  const parsedTickets = /^\d+$/.test(trimmed) ? Number(trimmed) : Number.NaN;
  const isValidCount =
    Number.isInteger(parsedTickets) && parsedTickets >= 1 && parsedTickets <= maxSeats;
  const stepperCount = Number.isInteger(parsedTickets) ? parsedTickets : 1;
  const total = isValidCount ? (event.ticketPrice * parsedTickets).toFixed(2) : '0.00';

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isValidCount) {
      setError(`Please select between 1 and ${maxSeats} tickets.`);
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm(event.id, parsedTickets);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete booking');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="book-modal-title"
        className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="font-mono text-xs text-indigo-400">{event.eventCode}</span>
            <h2 id="book-modal-title" className="text-xl font-bold text-white">
              {event.name}
            </h2>
            <p className="mt-0.5 text-sm text-slate-400">{event.venue}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleConfirm} noValidate className="mt-6 space-y-5">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-400">Price per ticket</span>
              <span className="font-semibold text-white">${event.ticketPrice.toFixed(2)}</span>
            </div>
            <div className="mt-1 flex items-center justify-between text-sm">
              <span className="text-slate-400">Available seats</span>
              <span className="font-semibold text-emerald-400">{maxSeats}</span>
            </div>
          </div>

          <div>
            <label
              htmlFor="ticket-quantity"
              className="mb-2 block text-sm font-medium text-slate-300"
            >
              Number of Tickets
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease tickets"
                onClick={() => {
                  setError(null);
                  setTicketsInput(String(Math.max(1, stepperCount - 1)));
                }}
                disabled={stepperCount <= 1}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-white transition hover:bg-slate-700 disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>

              <input
                id="ticket-quantity"
                type="number"
                min={1}
                max={maxSeats}
                step={1}
                value={ticketsInput}
                onChange={(e) => {
                  setError(null);
                  setTicketsInput(e.target.value);
                }}
                className="h-11 w-full rounded-xl border border-slate-700 bg-slate-950 text-center text-lg font-bold text-white focus:border-indigo-500 focus:outline-none"
              />

              <button
                type="button"
                aria-label="Increase tickets"
                onClick={() => {
                  setError(null);
                  setTicketsInput(String(Math.min(maxSeats, stepperCount + 1)));
                }}
                disabled={stepperCount >= maxSeats}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-white transition hover:bg-slate-700 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-indigo-500/20 bg-indigo-500/10 px-4 py-3">
            <span className="text-sm font-medium text-indigo-200">Total Amount</span>
            <span
              data-testid="booking-total"
              className="text-2xl font-extrabold text-white"
            >
              ${total}
            </span>
          </div>

          {error && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
              {error}
            </p>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 disabled:opacity-60"
            >
              <Ticket className="h-4 w-4" />
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
