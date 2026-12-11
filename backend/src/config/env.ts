import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();

export interface EnvConfig {
  port: number;
  jwtSecret: string;
  databasePath: string;
  corsOrigin: string;
}

export function loadEnv(): EnvConfig {
  const port = Number(process.env.PORT ?? 4000);
  const jwtSecret = process.env.JWT_SECRET ?? 'dev-event-ticket-booking-secret-key';
  const rawDbPath = process.env.DATABASE_PATH ?? './data/events.db';
  const databasePath = path.resolve(process.cwd(), rawDbPath);
  const corsOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:5173';

  return {
    port: Number.isFinite(port) && port > 0 ? port : 4000,
    jwtSecret,
    databasePath,
    corsOrigin
  };
}
