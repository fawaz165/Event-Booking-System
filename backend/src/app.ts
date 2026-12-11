import express, { type Express } from 'express';
import cors from 'cors';
import type { DatabaseSync } from 'node:sqlite';
import { UserRepository } from './repositories/userRepository.js';
import { AuthService } from './services/authService.js';
import { createAuthMiddleware } from './middleware/authMiddleware.js';
import { AuthController } from './controllers/authController.js';
import { createAuthRouter } from './routes/authRoutes.js';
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
  const authService = new AuthService(userRepository, deps.jwtSecret);
  const { requireAuth } = createAuthMiddleware(authService);

  const authController = new AuthController(authService);
  app.use('/api/auth', createAuthRouter(authController, requireAuth));

  app.use(errorHandler);

  return app;
}
