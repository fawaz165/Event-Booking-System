import express, { type Express } from 'express';
import cors from 'cors';
import type { DatabaseSync } from 'node:sqlite';
import { UserRepository } from './repositories/userRepository.js';
import { EventRepository } from './repositories/eventRepository.js';
import { BookingRepository } from './repositories/bookingRepository.js';
import { AuthService } from './services/authService.js';
import { EventService } from './services/eventService.js';
import { BookingService } from './services/bookingService.js';
import { createAuthMiddleware } from './middleware/authMiddleware.js';
import { AuthController } from './controllers/authController.js';
import { EventController } from './controllers/eventController.js';
import { BookingController } from './controllers/bookingController.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createEventRouter } from './routes/eventRoutes.js';
import { createBookingRouter } from './routes/bookingRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';

export interface AppDependencies {
  db: DatabaseSync;
  jwtSecret: string;
  corsOrigin?: string;
}

/**
 * Creates the Express application with injected dependencies for testability.
 */
export function createApp(deps: AppDependencies): Express {
  const app = express();

  app.use(cors({ origin: deps.corsOrigin ?? '*' }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  const userRepository = new UserRepository(deps.db);
  const eventRepository = new EventRepository(deps.db);
  const bookingRepository = new BookingRepository(deps.db);

  const authService = new AuthService(userRepository, deps.jwtSecret);
  const eventService = new EventService(eventRepository);
  const bookingService = new BookingService(bookingRepository, eventRepository);

  const { requireAuth, requireAdmin } = createAuthMiddleware(authService);

  const authController = new AuthController(authService);
  const eventController = new EventController(eventService);
  const bookingController = new BookingController(bookingService);

  app.use('/api/auth', createAuthRouter(authController, requireAuth));
  app.use(
    '/api/events',
    createEventRouter(eventController, bookingController, requireAuth, requireAdmin)
  );
  app.use('/api/bookings', createBookingRouter(bookingController, requireAuth));

  app.use(errorHandler);

  return app;
}
