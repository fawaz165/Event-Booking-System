import express, { type Express } from 'express';
import cors from 'cors';
import type { DatabaseSync } from 'node:sqlite';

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

  return app;
}
