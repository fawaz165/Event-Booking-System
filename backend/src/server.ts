import { loadEnv } from './config/env.js';
import { openDatabase } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { createApp } from './app.js';

async function bootstrap(): Promise<void> {
  const env = loadEnv();
  const db = openDatabase(env.databasePath);

  await seedDatabase(db, env);

  const app = createApp({
    db,
    jwtSecret: env.jwtSecret,
    corsOrigin: env.corsOrigin
  });

  app.listen(env.port, () => {
    console.log(`Event Ticket Booking API running on http://localhost:${env.port}`);
    console.log(`SQLite database file: ${env.databasePath}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
