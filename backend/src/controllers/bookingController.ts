import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import type { BookingService } from '../services/bookingService.js';
import { UnauthorizedError } from '../utils/errors.js';
import { parsePositiveIntId } from '../utils/validation.js';

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required');
      }
      const eventId = parsePositiveIntId(String(req.params.id), 'event ID');
      const result = this.bookingService.bookTickets({
        userId: req.user.sub,
        eventId,
        tickets: req.body?.tickets
      });
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };

  addSeats = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const eventId = parsePositiveIntId(String(req.params.id), 'event ID');
      const event = this.bookingService.addSeats(eventId, req.body?.seats);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  myBookings = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required');
      }
      const bookings = this.bookingService.getUserBookings(req.user.sub);
      res.status(200).json({ bookings });
    } catch (err) {
      next(err);
    }
  };

  cancel = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required');
      }
      const bookingId = parsePositiveIntId(String(req.params.id), 'booking ID');
      const booking = this.bookingService.cancelBooking({
        userId: req.user.sub,
        bookingId
      });
      res.status(200).json({ booking });
    } catch (err) {
      next(err);
    }
  };
}
