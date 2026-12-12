import bcrypt from 'bcryptjs';
import type { DatabaseSync } from 'node:sqlite';
import { openDatabase } from './database.js';
import { loadEnv } from '../config/env.js';
import { UserRepository } from '../repositories/userRepository.js';
import { EventRepository } from '../repositories/eventRepository.js';
import { requireNonEmptyString, validateEmail } from '../utils/validation.js';

function daysFromNowIso(days: number, hourUtc = 19): string {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date.toISOString();
}

interface SeedOptions {
  isProduction?: boolean;
  initialAdminEmail?: string;
  initialAdminPassword?: string;
}

/**
 * Seeds development demo accounts, the initial production admin, and sample events idempotently.
 */
export async function seedDatabase(
  db: DatabaseSync,
  options: SeedOptions = loadEnv()
): Promise<void> {
  const userRepo = new UserRepository(db);
  const eventRepo = new EventRepository(db);

  if (options.isProduction) {
    if (!userRepo.hasAdmin()) {
      if (!options.initialAdminEmail || !options.initialAdminPassword) {
        throw new Error(
          'INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD are required until a production admin exists.'
        );
      }

      const email = validateEmail(options.initialAdminEmail);
      const password = requireNonEmptyString(
        options.initialAdminPassword,
        'Initial admin password',
        6
      );
      if (userRepo.findByEmail(email)) {
        throw new Error('INITIAL_ADMIN_EMAIL is already registered to a non-admin account.');
      }

      const passwordHash = await bcrypt.hash(password, 10);
      userRepo.create({
        name: 'EventPass Admin',
        email,
        passwordHash,
        role: 'admin'
      });
    }
  } else {
    const adminEmail = 'admin@eventpass.dev';
    if (!userRepo.findByEmail(adminEmail)) {
      const passwordHash = await bcrypt.hash('Admin@1234', 10);
      userRepo.create({
        name: 'EventPass Admin',
        email: adminEmail,
        passwordHash,
        role: 'admin'
      });
    }

    const demoEmail = 'alex@eventpass.dev';
    if (!userRepo.findByEmail(demoEmail)) {
      const passwordHash = await bcrypt.hash('User@1234', 10);
      userRepo.create({
        name: 'Alex Rivera',
        email: demoEmail,
        passwordHash,
        role: 'user'
      });
    }
  }

  const sampleEvents = [
    {
      eventCode: 'CONC-2027-NY',
      name: 'Midnight Neon Symphony',
      venue: 'Beacon Theatre, New York',
      category: 'concert',
      dateTime: daysFromNowIso(7, 20),
      ticketPrice: 89.5,
      seatsAvailable: 140
    },
    {
      eventCode: 'CONF-2027-SF',
      name: 'Full-Stack & AI Engineering Summit',
      venue: 'Moscone West, San Francisco',
      category: 'conference',
      dateTime: daysFromNowIso(14, 9),
      ticketPrice: 249.0,
      seatsAvailable: 320
    },
    {
      eventCode: 'SPRT-2027-CH',
      name: 'Championship Night Finals',
      venue: 'United Center, Chicago',
      category: 'sports',
      dateTime: daysFromNowIso(21, 18),
      ticketPrice: 135.0,
      seatsAvailable: 18
    },
    {
      eventCode: 'THTR-2027-LN',
      name: 'The Glass Horizon',
      venue: 'Lyric Theatre, London',
      category: 'theatre',
      dateTime: daysFromNowIso(28, 19),
      ticketPrice: 72.0,
      seatsAvailable: 65
    },
    {
      eventCode: 'CONC-2027-LA',
      name: 'Solstice Electronic Festival',
      venue: 'Greek Theatre, Los Angeles',
      category: 'concert',
      dateTime: daysFromNowIso(35, 21),
      ticketPrice: 115.0,
      seatsAvailable: 0
    },
    {
      eventCode: 'CONF-2027-AU',
      name: 'Cloud Architecture & TDD Forum',
      venue: 'Austin Convention Center',
      category: 'conference',
      dateTime: daysFromNowIso(42, 10),
      ticketPrice: 180.0,
      seatsAvailable: 210
    }
  ];

  for (const event of sampleEvents) {
    if (!eventRepo.findByEventCode(event.eventCode)) {
      eventRepo.create(event);
    }
  }
}

// Run directly via `npm run seed`
const isDirectRun =
  typeof process.argv[1] === 'string' &&
  (process.argv[1].endsWith('seed.ts') || process.argv[1].endsWith('seed.js'));

if (isDirectRun) {
  const env = loadEnv();
  const db = openDatabase(env.databasePath);
  seedDatabase(db, env)
    .then(() => {
      console.log(`Database seeded successfully at ${env.databasePath}`);
      db.close();
    })
    .catch((err) => {
      console.error('Failed to seed database:', err);
      db.close();
      process.exit(1);
    });
}
