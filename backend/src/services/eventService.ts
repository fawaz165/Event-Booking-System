import { EventRepository, type EventSearchFilters } from '../repositories/eventRepository.js';
import type { EventRecord } from '../types/domain.js';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors.js';
import {
  parseIsoDateTime,
  parseNonNegativeNumber,
  parseWholeNumber,
  requireNonEmptyString
} from '../utils/validation.js';

export interface CreateEventInput {
  eventCode: unknown;
  name: unknown;
  venue: unknown;
  category: unknown;
  dateTime: unknown;
  ticketPrice: unknown;
  seatsAvailable: unknown;
}

export type UpdateEventInput = Partial<CreateEventInput>;

export interface SearchEventsQuery {
  q?: unknown;
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  startDate?: unknown;
  endDate?: unknown;
  minPrice?: unknown;
  maxPrice?: unknown;
  includePast?: unknown;
}

export class EventService {
  constructor(private readonly eventRepository: EventRepository) {}

  createEvent(input: CreateEventInput): EventRecord {
    const eventCode = requireNonEmptyString(input.eventCode, 'Event code').toUpperCase();
    const name = requireNonEmptyString(input.name, 'Event name', 2);
    const venue = requireNonEmptyString(input.venue, 'Venue', 2);
    const category = requireNonEmptyString(input.category, 'Category').toLowerCase();
    const dateTime = parseIsoDateTime(input.dateTime, 'dateTime');
    const ticketPrice = parseNonNegativeNumber(input.ticketPrice, 'Ticket price');
    const seatsAvailable = parseWholeNumber(input.seatsAvailable, 'Seats available', 0);

    const existing = this.eventRepository.findByEventCode(eventCode);
    if (existing) {
      throw new ConflictError(`Event code '${eventCode}' already exists`);
    }

    return this.eventRepository.create({
      eventCode,
      name,
      venue,
      category,
      dateTime,
      ticketPrice,
      seatsAvailable
    });
  }

  listEvents(options?: { includePast?: boolean }): EventRecord[] {
    return this.eventRepository.listAll({
      includePast: Boolean(options?.includePast),
      nowIso: new Date().toISOString()
    });
  }

  searchEvents(query: SearchEventsQuery): EventRecord[] {
    const filters: EventSearchFilters = {
      includePast: query.includePast === 'true' || query.includePast === true,
      nowIso: new Date().toISOString()
    };

    if (typeof query.q === 'string' && query.q.trim()) {
      filters.q = query.q.trim();
    }
    if (typeof query.name === 'string' && query.name.trim()) {
      filters.name = query.name.trim();
    }
    if (typeof query.venue === 'string' && query.venue.trim()) {
      filters.venue = query.venue.trim();
    }
    if (typeof query.category === 'string' && query.category.trim()) {
      filters.category = query.category.trim().toLowerCase();
    }
    if (typeof query.startDate === 'string' && query.startDate.trim()) {
      filters.startDate = parseIsoDateTime(query.startDate, 'startDate');
    }
    if (typeof query.endDate === 'string' && query.endDate.trim()) {
      filters.endDate = parseIsoDateTime(query.endDate, 'endDate');
    }
    if (query.minPrice !== undefined && query.minPrice !== '') {
      const min = Number(query.minPrice);
      if (!Number.isFinite(min) || min < 0) {
        throw new BadRequestError('minPrice must be a non-negative number');
      }
      filters.minPrice = min;
    }
    if (query.maxPrice !== undefined && query.maxPrice !== '') {
      const max = Number(query.maxPrice);
      if (!Number.isFinite(max) || max < 0) {
        throw new BadRequestError('maxPrice must be a non-negative number');
      }
      filters.maxPrice = max;
    }

    if (
      filters.startDate &&
      filters.endDate &&
      filters.startDate > filters.endDate
    ) {
      throw new BadRequestError('startDate cannot be after endDate');
    }

    if (
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    ) {
      throw new BadRequestError('minPrice cannot be greater than maxPrice');
    }

    return this.eventRepository.search(filters);
  }

  getEventById(id: number): EventRecord {
    const event = this.eventRepository.findById(id);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    return event;
  }

  updateEvent(id: number, input: UpdateEventInput): EventRecord {
    const current = this.getEventById(id);

    const eventCode =
      input.eventCode !== undefined
        ? requireNonEmptyString(input.eventCode, 'Event code').toUpperCase()
        : current.eventCode;
    const name =
      input.name !== undefined
        ? requireNonEmptyString(input.name, 'Event name', 2)
        : current.name;
    const venue =
      input.venue !== undefined
        ? requireNonEmptyString(input.venue, 'Venue', 2)
        : current.venue;
    const category =
      input.category !== undefined
        ? requireNonEmptyString(input.category, 'Category').toLowerCase()
        : current.category;
    const dateTime =
      input.dateTime !== undefined
        ? parseIsoDateTime(input.dateTime, 'dateTime')
        : current.dateTime;
    const ticketPrice =
      input.ticketPrice !== undefined
        ? parseNonNegativeNumber(input.ticketPrice, 'Ticket price')
        : current.ticketPrice;
    const seatsAvailable =
      input.seatsAvailable !== undefined
        ? parseWholeNumber(input.seatsAvailable, 'Seats available', 0)
        : current.seatsAvailable;

    const conflicting = this.eventRepository.findByEventCode(eventCode);
    if (conflicting && conflicting.id !== id) {
      throw new ConflictError(`Event code '${eventCode}' already exists`);
    }

    return this.eventRepository.update(id, {
      eventCode,
      name,
      venue,
      category,
      dateTime,
      ticketPrice,
      seatsAvailable
    });
  }

  deleteEvent(id: number): void {
    const deleted = this.eventRepository.delete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
  }
}
