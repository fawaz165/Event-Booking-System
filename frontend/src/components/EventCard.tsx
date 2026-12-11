import { Calendar, MapPin, Pencil, PlusCircle, Ticket, Trash2, Users } from 'lucide-react';
import type { EventItem } from '../types';

const CATEGORY_STYLES: Record<string, { badge: string; accent: string }> = {
  concert: {
    badge: 'bg-fuchsia-500/15 text-fuchsia-300 ring-fuchsia-500/30',
    accent: 'from-fuchsia-500 via-violet-500 to-indigo-500'
  },
  conference: {
    badge: 'bg-sky-500/15 text-sky-300 ring-sky-500/30',
    accent: 'from-sky-500 via-cyan-500 to-teal-500'
  },
  sports: {
    badge: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
    accent: 'from-emerald-500 via-lime-500 to-teal-500'
  },
  theatre: {
    badge: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
    accent: 'from-amber-500 via-orange-500 to-rose-500'
  }
};

interface EventCardProps {
  event: EventItem;
  isAdmin: boolean;
  onBook: (event: EventItem) => void;
  onEdit?: (event: EventItem) => void;
  onDelete?: (event: EventItem) => void;
  onAddSeats?: (event: EventItem) => void;
}

export function EventCard({
  event,
  isAdmin,
  onBook,
  onEdit,
  onDelete,
  onAddSeats
}: EventCardProps) {
  const eventDate = new Date(event.dateTime);
  const isPast = eventDate.getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const isDisabled = isPast || isSoldOut;

  const style = CATEGORY_STYLES[event.category.toLowerCase()] ?? {
    badge: 'bg-indigo-500/15 text-indigo-300 ring-indigo-500/30',
    accent: 'from-indigo-500 via-purple-500 to-pink-500'
  };

  const formattedDate = eventDate.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
  const formattedTime = eventDate.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit'
  });

  const buttonLabel = isPast ? 'Event Started' : isSoldOut ? 'Sold Out' : 'Book Tickets';

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/75 shadow-lg transition duration-200 hover:-translate-y-0.5 hover:border-slate-700 hover:shadow-2xl hover:shadow-indigo-950/30">
      <div className={`h-1.5 w-full bg-gradient-to-r ${style.accent}`} />

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ${style.badge}`}
          >
            {event.category}
          </span>
          <span className="rounded-md border border-slate-800 bg-slate-950 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-400">
            {event.eventCode}
          </span>
        </div>

        <h3 className="mt-3 text-lg font-bold leading-snug text-white group-hover:text-indigo-200">
          {event.name}
        </h3>

        <div className="mt-3 space-y-2 text-sm text-slate-300">
          <div className="flex items-center gap-2 text-slate-400">
            <MapPin className="h-4 w-4 shrink-0 text-indigo-400" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <Calendar className="h-4 w-4 shrink-0 text-indigo-400" />
            <span>
              {formattedDate} · {formattedTime}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-indigo-400" />
            {isSoldOut ? (
              <span className="font-semibold text-rose-400">0 seats left</span>
            ) : event.seatsAvailable <= 20 ? (
              <span className="font-semibold text-amber-300">
                Only {event.seatsAvailable} seats left
              </span>
            ) : (
              <span className="text-emerald-300">{event.seatsAvailable} seats left</span>
            )}
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-slate-800/80 pt-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-500">Ticket Price</p>
            <p className="text-xl font-extrabold text-white">
              ${event.ticketPrice.toFixed(2)}
            </p>
          </div>

          <button
            type="button"
            disabled={isDisabled}
            onClick={() => onBook(event)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              isDisabled
                ? 'cursor-not-allowed border border-slate-800 bg-slate-800/60 text-slate-500'
                : 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500'
            }`}
          >
            <Ticket className="h-4 w-4" />
            {buttonLabel}
          </button>
        </div>

        {isAdmin && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-800/60 pt-3">
            <button
              type="button"
              onClick={() => onAddSeats?.(event)}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Add Seats
            </button>
            <button
              type="button"
              onClick={() => onEdit?.(event)}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-800/70 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDelete?.(event)}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
