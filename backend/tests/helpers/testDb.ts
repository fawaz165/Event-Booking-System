import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { openDatabase } from '../../src/db/database.js';
import { createApp } from '../../src/app.js';
import type { Express } from 'express';

export interface TestContext {
  app: Express;
  db: DatabaseSync;
  dbPath: string;
  jwtSecret: string;
  cleanup: () => void;
}

export function createTestContext(): TestContext {
  const dbPath = path.join(
    os.tmpdir(),
    `event-booking-test-${crypto.randomUUID()}.db`
  );
  const db = openDatabase(dbPath);
  const jwtSecret = 'test-jwt-secret-key-for-tdd';
  const app = createApp({ db, jwtSecret });

  const cleanup = () => {
    try {
      db.close();
    } catch {
      // Ignore if already closed
    }
    for (const suffix of ['', '-wal', '-shm']) {
      const target = `${dbPath}${suffix}`;
      if (fs.existsSync(target)) {
        try {
          fs.unlinkSync(target);
        } catch {
          // Ignore transient Windows file lock
        }
      }
    }
  };

  return { app, db, dbPath, jwtSecret, cleanup };
}
