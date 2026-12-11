import type {
  BookingWithEvent,
  EventItem,
  EventPayload,
  EventSearchParams,
  User
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL ?? '/api';

export class ApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(
      typeof data.error === 'string' ? data.error : 'Request failed',
      response.status
    );
  }
  return data as T;
}

export interface AuthResponse {
  token: string;
  user: User;
}

function toDateBoundaryIso(value: string, endOfDay: boolean): string {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const suffix = endOfDay ? 'T23:59:59.999' : 'T00:00:00.000';
    return new Date(`${trimmed}${suffix}`).toISOString();
  }
  const date = new Date(trimmed);
  if (endOfDay) {
    date.setHours(23, 59, 59, 999);
  }
  return date.toISOString();
}

export const apiClient = {
  register(payload: { name: string; email: string; password: string }): Promise<AuthResponse> {
    return requestJson<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  login(payload: { email: string; password: string }): Promise<AuthResponse> {
    return requestJson<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  getProfile(token: string): Promise<{ user: User }> {
    return requestJson<{ user: User }>('/auth/me', {}, token);
  },

  listEvents(token: string, includePast = false): Promise<{ events: EventItem[] }> {
    const qs = includePast ? '?includePast=true' : '';
    return requestJson<{ events: EventItem[] }>(`/events${qs}`, {}, token);
  },

  searchEvents(token: string, params: EventSearchParams): Promise<{ events: EventItem[] }> {
    const searchParams = new URLSearchParams();
    if (params.q?.trim()) searchParams.set('q', params.q.trim());
    if (params.name?.trim()) searchParams.set('name', params.name.trim());
    if (params.venue?.trim()) searchParams.set('venue', params.venue.trim());
    if (params.category && params.category !== 'all') {
      searchParams.set('category', params.category);
    }
    if (params.startDate) {
      searchParams.set('startDate', toDateBoundaryIso(params.startDate, false));
    }
    if (params.endDate) {
      searchParams.set('endDate', toDateBoundaryIso(params.endDate, true));
    }
    if (params.minPrice?.trim()) searchParams.set('minPrice', params.minPrice.trim());
    if (params.maxPrice?.trim()) searchParams.set('maxPrice', params.maxPrice.trim());
    if (params.includePast) searchParams.set('includePast', 'true');

    const query = searchParams.toString();
    return requestJson<{ events: EventItem[] }>(
      `/events/search${query ? `?${query}` : ''}`,
      {},
      token
    );
  },

  createEvent(token: string, payload: EventPayload): Promise<{ event: EventItem }> {
    return requestJson<{ event: EventItem }>(
      '/events',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  updateEvent(
    token: string,
    eventId: number,
    payload: Partial<EventPayload>
  ): Promise<{ event: EventItem }> {
    return requestJson<{ event: EventItem }>(
      `/events/${eventId}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    );
  },

  deleteEvent(token: string, eventId: number): Promise<{ message: string }> {
    return requestJson<{ message: string }>(
      `/events/${eventId}`,
      { method: 'DELETE' },
      token
    );
  },

  bookTickets(
    token: string,
    eventId: number,
    tickets: number
  ): Promise<{ booking: BookingWithEvent; event: EventItem }> {
    return requestJson<{ booking: BookingWithEvent; event: EventItem }>(
      `/events/${eventId}/book`,
      { method: 'POST', body: JSON.stringify({ tickets }) },
      token
    );
  },

  addSeats(token: string, eventId: number, seats: number): Promise<{ event: EventItem }> {
    return requestJson<{ event: EventItem }>(
      `/events/${eventId}/add-seats`,
      { method: 'POST', body: JSON.stringify({ seats }) },
      token
    );
  },

  getMyBookings(token: string): Promise<{ bookings: BookingWithEvent[] }> {
    return requestJson<{ bookings: BookingWithEvent[] }>('/bookings/me', {}, token);
  },

  cancelBooking(token: string, bookingId: number): Promise<{ booking: BookingWithEvent }> {
    return requestJson<{ booking: BookingWithEvent }>(
      `/bookings/${bookingId}/cancel`,
      { method: 'POST' },
      token
    );
  }
};
