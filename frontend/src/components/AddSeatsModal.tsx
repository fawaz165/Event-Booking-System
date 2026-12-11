import { useState } from 'react';
import { PlusCircle, X } from 'lucide-react';
import type { EventItem } from '../types';

interface AddSeatsModalProps {
  event: EventItem;
  onConfirm: (eventId: number, seats: number) => Promise<void>;
  onClose: () => void;
}

export function AddSeatsModal({ event, onConfirm, onClose }: AddSeatsModalProps) {
  const [seatsInput, setSeatsInput] = useState('25');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmed = seatsInput.trim();
  const parsedSeats = /^\d+$/.test(trimmed) ? Number(trimmed) : Number.NaN;
  const isValidSeats = Number.isInteger(parsedSeats) && parsedSeats >= 1;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isValidSeats) {
      setError('Seats to add must be a whole number of at least 1.');
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm(event.id, parsedSeats);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add seats');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between">
          <div>
            <span className="font-mono text-xs text-emerald-400">{event.eventCode}</span>
            <h2 className="text-lg font-bold text-white">Add Seats — {event.name}</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Current seats available: {event.seatsAvailable}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add seats modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div className="flex gap-2">
            {[10, 25, 50, 100].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setError(null);
                  setSeatsInput(String(preset));
                }}
                className={`flex-1 rounded-lg border py-1.5 text-xs font-semibold transition ${
                  parsedSeats === preset
                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                    : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                }`}
              >
                +{preset}
              </button>
            ))}
          </div>

          <div>
            <label
              htmlFor="seats-to-add"
              className="mb-1 block text-xs font-medium text-slate-300"
            >
              Seats to Add
            </label>
            <input
              id="seats-to-add"
              type="number"
              min={1}
              step={1}
              value={seatsInput}
              onChange={(e) => {
                setError(null);
                setSeatsInput(e.target.value);
              }}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base font-semibold text-white focus:border-emerald-500 focus:outline-none"
            />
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
              className="flex-1 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
            >
              <PlusCircle className="h-4 w-4" />
              {submitting ? 'Adding...' : 'Add Seats'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
