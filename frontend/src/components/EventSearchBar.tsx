import { Search, SlidersHorizontal, RotateCcw } from 'lucide-react';
import type { EventSearchParams } from '../types';

const CATEGORIES = ['all', 'concert', 'conference', 'sports', 'theatre'];

interface EventSearchBarProps {
  filters: EventSearchParams;
  isAdmin: boolean;
  onChange: (next: EventSearchParams) => void;
  onReset: () => void;
}

export function EventSearchBar({
  filters,
  isAdmin,
  onChange,
  onReset
}: EventSearchBarProps) {
  const update = (patch: Partial<EventSearchParams>) => {
    onChange({ ...filters, ...patch });
  };

  return (
    <section className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-4 shadow-xl backdrop-blur sm:p-5">
      <div className="flex flex-col gap-4">
        {/* Top row: keyword search + category pills */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              aria-label="Search events by name, venue, or code"
              placeholder="Search by event name, venue, or code..."
              value={filters.q ?? ''}
              onChange={(e) => update({ q: e.target.value })}
              className="w-full rounded-xl border border-slate-700/80 bg-slate-950/90 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORIES.map((category) => {
              const active = (filters.category ?? 'all') === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => update({ category })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                      : 'border border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom row: venue, date range, price range, reset */}
        <div className="grid grid-cols-1 gap-3 border-t border-slate-800/80 pt-3 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Venue
            </label>
            <input
              type="text"
              placeholder="e.g. Beacon Theatre"
              value={filters.venue ?? ''}
              onChange={(e) => update({ venue: e.target.value })}
              className="w-full rounded-lg border border-slate-800 bg-slate-950/90 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              From Date
            </label>
            <input
              type="date"
              aria-label="From date"
              value={filters.startDate ?? ''}
              onChange={(e) => update({ startDate: e.target.value })}
              className="w-full rounded-lg border border-slate-800 bg-slate-950/90 px-3 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              To Date
            </label>
            <input
              type="date"
              aria-label="To date"
              value={filters.endDate ?? ''}
              onChange={(e) => update({ endDate: e.target.value })}
              className="w-full rounded-lg border border-slate-800 bg-slate-950/90 px-3 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Min Price ($)
            </label>
            <input
              type="number"
              min="0"
              step="1"
              placeholder="0"
              value={filters.minPrice ?? ''}
              onChange={(e) => update({ minPrice: e.target.value })}
              className="w-full rounded-lg border border-slate-800 bg-slate-950/90 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Max Price ($)
            </label>
            <input
              type="number"
              min="0"
              step="1"
              placeholder="500"
              value={filters.maxPrice ?? ''}
              onChange={(e) => update({ maxPrice: e.target.value })}
              className="w-full rounded-lg border border-slate-800 bg-slate-950/90 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex items-end justify-between gap-2">
            {isAdmin && (
              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={Boolean(filters.includePast)}
                  onChange={(e) => update({ includePast: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-700 bg-slate-950 text-indigo-600 focus:ring-indigo-500"
                />
                Past
              </label>
            )}
            <button
              type="button"
              onClick={onReset}
              className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
        <SlidersHorizontal className="h-3 w-3" />
        <span>Filters update live against the backend search index</span>
      </div>
    </section>
  );
}
