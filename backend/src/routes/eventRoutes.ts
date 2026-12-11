import { Router, type RequestHandler } from 'express';
import { EventController } from '../controllers/eventController.js';
import { BookingController } from '../controllers/bookingController.js';

export function createEventRouter(
  controller: EventController,
  bookingController: BookingController,
  requireAuth: RequestHandler,
  requireAdmin: RequestHandler
): Router {
  const router = Router();

  router.use(requireAuth);

  // /search must be registered before /:id so Express does not treat 'search' as an ID.
  router.get('/search', controller.search);
  router.get('/', controller.list);
  router.get('/:id', controller.getById);

  router.post('/', requireAdmin, controller.create);
  router.put('/:id', requireAdmin, controller.update);
  router.delete('/:id', requireAdmin, controller.delete);

  router.post('/:id/book', bookingController.book);
  router.post('/:id/add-seats', requireAdmin, bookingController.addSeats);

  return router;
}
