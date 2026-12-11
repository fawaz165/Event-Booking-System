import { BookingRepository } from '../repositories/bookingRepository.js';
import { EventRepository } from '../repositories/eventRepository.js';
import type { BookingRecord, BookingWithEvent, EventRecord } from '../types/domain.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError
} from '../utils/errors.js';
import { parseWholeNumber } from '../utils/validation.js';

export interface BookTicketsResult {
  booking: BookingRecord;
  event: EventRecord;
}

export class BookingService {
  constructor(
    private readonly bookingRepository: BookingRepository,
    private readonly eventRepository: EventRepository
  ) {}

  bookTickets(input: {
    userId: number;
    eventId: number;
    tickets: unknown;
  }): BookTicketsResult {
    const tickets = parseWholeNumber(input.tickets, 'Tickets', 1);

    return this.bookingRepository.runInTransaction(() => {
      const event = this.eventRepository.findById(input.eventId);
      if (!event) {
        throw new NotFoundError('Event not found');
      }

      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new BadRequestError('Cannot book tickets for a past or already started event');
      }

      if (tickets > event.seatsAvailable) {
        throw new BadRequestError(
          `Requested ${tickets} ticket(s) exceeds the ${event.seatsAvailable} seat(s) available`
        );
      }

      const decremented = this.bookingRepository.decrementSeatsIfAvailable(event.id, tickets);
      if (!decremented) {
        throw new BadRequestError('Insufficient seats available for this booking');
      }

      const totalPrice = Math.round(event.ticketPrice * tickets * 100) / 100;
      const booking = this.bookingRepository.createBooking({
        userId: input.userId,
        eventId: event.id,
        tickets,
        totalPrice,
        bookedAt: new Date().toISOString()
      });

      const updatedEvent = this.eventRepository.findById(event.id);
      if (!updatedEvent) {
        throw new Error('Event disappeared after booking');
      }

      return { booking, event: updatedEvent };
    });
  }

  addSeats(eventId: number, rawSeats: unknown): EventRecord {
    const seats = parseWholeNumber(rawSeats, 'Seats', 1);

    return this.bookingRepository.runInTransaction(() => {
      const existing = this.eventRepository.findById(eventId);
      if (!existing) {
        throw new NotFoundError('Event not found');
      }

      this.bookingRepository.incrementSeats(eventId, seats);
      const updated = this.eventRepository.findById(eventId);
      if (!updated) {
        throw new Error('Failed to reload event after adding seats');
      }
      return updated;
    });
  }

  getUserBookings(userId: number): BookingWithEvent[] {
    return this.bookingRepository.findByUserIdWithEvent(userId);
  }

  cancelBooking(input: { userId: number; bookingId: number }): BookingRecord {
    return this.bookingRepository.runInTransaction(() => {
      const booking = this.bookingRepository.findById(input.bookingId);
      if (!booking) {
        throw new NotFoundError('Booking not found');
      }

      if (booking.userId !== input.userId) {
        throw new ForbiddenError('Only the user who made this booking can cancel it');
      }

      if (booking.status === 'cancelled') {
        throw new ConflictError('Booking is already cancelled');
      }

      const event = this.eventRepository.findById(booking.eventId);
      if (!event) {
        throw new NotFoundError('Associated event not found');
      }

      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new BadRequestError('Cannot cancel a booking after the event has already started');
      }

      const cancelled = this.bookingRepository.markCancelled(
        booking.id,
        new Date().toISOString()
      );
      this.bookingRepository.incrementSeats(booking.eventId, booking.tickets);
      return cancelled;
    });
  }
}
