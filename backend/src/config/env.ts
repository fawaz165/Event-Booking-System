import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();

export interface EnvConfig {
  port: number;
  jwtSecret: string;
  databasePath: string;
  corsOrigin: string;
  isProduction: boolean;
  initialAdminEmail: string | undefined;
  initialAdminPassword: string | undefined;
}

export function loadEnv(): EnvConfig {
  const isProduction = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT ?? 4000);
  const configuredJwtSecret = process.env.JWT_SECRET?.trim();
  const jwtSecret =
    configuredJwtSecret || (isProduction ? '' : 'dev-event-ticket-booking-secret-key');
  if (isProduction && jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be set to at least 32 characters in production.');
  }

  const rawDbPath = process.env.DATABASE_PATH ?? './data/events.db';
  const databasePath = path.isAbsolute(rawDbPath)
    ? rawDbPath
    : path.resolve(process.cwd(), rawDbPath);
  const corsOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:5173';

  return {
    port: Number.isFinite(port) && port > 0 ? port : 4000,
    jwtSecret,
    databasePath,
    corsOrigin,
    isProduction,
    initialAdminEmail: process.env.INITIAL_ADMIN_EMAIL,
    initialAdminPassword: process.env.INITIAL_ADMIN_PASSWORD
  };
}
