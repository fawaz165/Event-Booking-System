import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import type { DatabaseSync } from 'node:sqlite';
import { openDatabase } from '../../src/db/database.js';
import { createApp } from '../../src/app.js';
import { UserRepository } from '../../src/repositories/userRepository.js';
import type { Express } from 'express';

export interface TestContext {
  app: Express;
  db: DatabaseSync;
  dbPath: string;
  jwtSecret: string;
  cleanup: () => void;
  createUserAndToken: (overrides?: {
    name?: string;
    email?: string;
    password?: string;
  }) => Promise<{ token: string; userId: number; email: string }>;
  createAdminAndToken: (overrides?: {
    name?: string;
    email?: string;
    password?: string;
  }) => Promise<{ token: string; userId: number; email: string }>;
}

export function createTestContext(): TestContext {
  const dbPath = path.join(
    os.tmpdir(),
    `event-booking-test-${crypto.randomUUID()}.db`
  );
  const db = openDatabase(dbPath);
  const jwtSecret = 'test-jwt-secret-key-for-tdd';
  const app = createApp({ db, jwtSecret });

  const createUserAndToken = async (overrides?: {
    name?: string;
    email?: string;
    password?: string;
  }) => {
    const email = overrides?.email ?? `user-${crypto.randomUUID()}@example.com`;
    const password = overrides?.password ?? 'Password123!';
    const name = overrides?.name ?? 'Standard User';

    const res = await request(app)
      .post('/api/auth/register')
      .send({ name, email, password });

    return {
      token: res.body.token as string,
      userId: res.body.user.id as number,
      email
    };
  };

  const createAdminAndToken = async (overrides?: {
    name?: string;
    email?: string;
    password?: string;
  }) => {
    const email = overrides?.email ?? `admin-${crypto.randomUUID()}@example.com`;
    const password = overrides?.password ?? 'AdminPass123!';
    const name = overrides?.name ?? 'Admin User';

    const userRepo = new UserRepository(db);
    const passwordHash = await bcrypt.hash(password, 4);
    const admin = userRepo.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role: 'admin'
    });

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email, password });

    return {
      token: loginRes.body.token as string,
      userId: admin.id,
      email: admin.email
    };
  };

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

  return {
    app,
    db,
    dbPath,
    jwtSecret,
    cleanup,
    createUserAndToken,
    createAdminAndToken
  };
}
