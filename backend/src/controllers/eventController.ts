import type { NextFunction, Request, Response } from 'express';
import type { EventService } from '../services/eventService.js';
import { parsePositiveIntId } from '../utils/validation.js';

export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const event = this.eventService.createEvent(req.body ?? {});
      res.status(201).json({ event });
    } catch (err) {
      next(err);
    }
  };

  list = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const includePast = req.query.includePast === 'true';
      const events = this.eventService.listEvents({ includePast });
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  search = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const events = this.eventService.searchEvents(req.query);
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  getById = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const id = parsePositiveIntId(String(req.params.id), 'event ID');
      const event = this.eventService.getEventById(id);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  update = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const id = parsePositiveIntId(String(req.params.id), 'event ID');
      const event = this.eventService.updateEvent(id, req.body ?? {});
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  delete = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const id = parsePositiveIntId(String(req.params.id), 'event ID');
      this.eventService.deleteEvent(id);
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (err) {
      next(err);
    }
  };
}
