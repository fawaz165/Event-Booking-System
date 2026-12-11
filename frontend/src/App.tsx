import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Sparkles } from 'lucide-react';
import { apiClient } from './api/client';
import { useAuth } from './context/AuthContext';
import { AuthPage } from './pages/AuthPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { Navbar, type ActiveTab } from './components/Navbar';
import { EventSearchBar } from './components/EventSearchBar';
import { EventCard } from './components/EventCard';
import { BookTicketsModal } from './components/BookTicketsModal';
import { AdminEventModal } from './components/AdminEventModal';
import { AddSeatsModal } from './components/AddSeatsModal';
import { Toast, type ToastMessage } from './components/Toast';
import type {
  BookingWithEvent,
  EventItem,
  EventPayload,
  EventSearchParams
} from './types';

const INITIAL_FILTERS: EventSearchParams = {
  q: '',
  venue: '',
  category: 'all',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
  includePast: false
};

function hasActiveSearch(filters: EventSearchParams): boolean {
  return Boolean(
    filters.q?.trim() ||
      filters.venue?.trim() ||
      (filters.category && filters.category !== 'all') ||
      filters.startDate ||
      filters.endDate ||
      filters.minPrice?.trim() ||
      filters.maxPrice?.trim()
  );
}

export function App() {
  const { user, token, isLoading, login, register, logout } = useAuth();

  const [activeTab, setActiveTab] = useState<ActiveTab>('events');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<BookingWithEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [bookingsLoading, setBookingsLoading] = useState(false);

  const [filters, setFilters] = useState<EventSearchParams>(INITIAL_FILTERS);
  const [bookingTarget, setBookingTarget] = useState<EventItem | null>(null);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [addSeatsTarget, setAddSeatsTarget] = useState<EventItem | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const handleLogout = useCallback(() => {
    setActiveTab('events');
    setFilters(INITIAL_FILTERS);
    setToast(null);
    logout();
  }, [logout]);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ id: Date.now(), type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadEvents = useCallback(async () => {
    if (!token) return;
    setEventsLoading(true);
    try {
      const res = hasActiveSearch(filters)
        ? await apiClient.searchEvents(token, filters)
        : await apiClient.listEvents(token, Boolean(filters.includePast));
      setEvents(res.events);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setEventsLoading(false);
    }
  }, [token, filters, notify]);

  const loadBookings = useCallback(async () => {
    if (!token) return;
    setBookingsLoading(true);
    try {
      const res = await apiClient.getMyBookings(token);
      setBookings(res.bookings);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setBookingsLoading(false);
    }
  }, [token, notify]);

  useEffect(() => {
    if (!token) return;
    const timer = setTimeout(() => {
      void loadEvents();
    }, 150);
    return () => clearTimeout(timer);
  }, [token, loadEvents]);

  useEffect(() => {
    if (!token) return;
    void loadBookings();
  }, [token, loadBookings]);

  const handleBookTickets = async (eventId: number, tickets: number) => {
    if (!token) return;
    const res = await apiClient.bookTickets(token, eventId, tickets);
    notify('success', `Booked ${tickets} ticket(s) for ${res.event.name}!`);
    await Promise.all([loadEvents(), loadBookings()]);
  };

  const handleCancelBooking = async (bookingId: number) => {
    if (!token) return;
    try {
      await apiClient.cancelBooking(token, bookingId);
      notify('success', 'Booking cancelled and seats returned to availability.');
      await Promise.all([loadEvents(), loadBookings()]);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not cancel booking');
    }
  };

  const handleSaveEvent = async (payload: EventPayload, existingId?: number) => {
    if (!token) return;
    if (existingId) {
      await apiClient.updateEvent(token, existingId, payload);
      notify('success', `Updated event "${payload.name}".`);
    } else {
      await apiClient.createEvent(token, payload);
      notify('success', `Created event "${payload.name}".`);
    }
    await loadEvents();
  };

  const handleDeleteEvent = async (event: EventItem) => {
    if (!token) return;
    if (!window.confirm(`Delete "${event.name}" (${event.eventCode})?`)) {
      return;
    }
    try {
      await apiClient.deleteEvent(token, event.id);
      notify('success', `Deleted event "${event.name}".`);
      await Promise.all([loadEvents(), loadBookings()]);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to delete event');
    }
  };

  const handleAddSeats = async (eventId: number, seats: number) => {
    if (!token) return;
    const res = await apiClient.addSeats(token, eventId, seats);
    notify('success', `Added ${seats} seat(s). Total available: ${res.event.seatsAvailable}.`);
    await loadEvents();
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">
        <div className="flex items-center gap-3">
          <Sparkles className="h-6 w-6 animate-pulse text-indigo-400" />
          <span className="text-sm font-medium">Loading EventPass...</span>
        </div>
      </div>
    );
  }

  if (!user || !token) {
    return <AuthPage onLogin={login} onRegister={register} />;
  }

  const isAdmin = user.role === 'admin';
  const activeBookingsCount = bookings.filter((b) => b.status === 'confirmed').length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar
        user={user}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onCreateEvent={() => setShowCreateModal(true)}
        onLogout={handleLogout}
        bookingsCount={activeBookingsCount}
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {activeTab === 'events' ? (
          <div className="space-y-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  Upcoming Events
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                  Browse live concerts, tech conferences, theatre shows, and sports fixtures.
                </p>
              </div>
              <div className="text-xs font-medium text-slate-400">
                Showing {events.length} {events.length === 1 ? 'event' : 'events'}
              </div>
            </div>

            <EventSearchBar
              filters={filters}
              isAdmin={isAdmin}
              onChange={setFilters}
              onReset={() => setFilters(INITIAL_FILTERS)}
            />

            {eventsLoading ? (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-72 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60"
                  />
                ))}
              </div>
            ) : events.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-16 text-center">
                <CalendarDays className="mx-auto h-10 w-10 text-slate-600" />
                <h3 className="mt-3 text-lg font-semibold text-white">
                  No matching events found
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  Try adjusting your search query or clearing active filters.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {events.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    isAdmin={isAdmin}
                    onBook={setBookingTarget}
                    onEdit={setEditingEvent}
                    onDelete={handleDeleteEvent}
                    onAddSeats={setAddSeatsTarget}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                My Bookings
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                Review your ticket reservations and manage upcoming cancellations.
              </p>
            </div>
            <MyBookingsPage
              bookings={bookings}
              loading={bookingsLoading}
              onCancelBooking={handleCancelBooking}
            />
          </div>
        )}
      </main>

      {bookingTarget && (
        <BookTicketsModal
          event={bookingTarget}
          onConfirm={handleBookTickets}
          onClose={() => setBookingTarget(null)}
        />
      )}

      {(showCreateModal || editingEvent) && (
        <AdminEventModal
          initialEvent={editingEvent}
          onSave={handleSaveEvent}
          onClose={() => {
            setShowCreateModal(false);
            setEditingEvent(null);
          }}
        />
      )}

      {addSeatsTarget && (
        <AddSeatsModal
          event={addSeatsTarget}
          onConfirm={handleAddSeats}
          onClose={() => setAddSeatsTarget(null)}
        />
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default App;
