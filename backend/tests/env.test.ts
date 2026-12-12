import { afterEach, describe, expect, it, vi } from 'vitest';
import path from 'node:path';
import { loadEnv } from '../src/config/env.js';

describe('environment configuration', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('keeps the development JWT fallback when no secret is configured', () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('JWT_SECRET', '');

    expect(loadEnv().jwtSecret).toBe('dev-event-ticket-booking-secret-key');
  });

  it('rejects a missing or weak production JWT secret without including its value', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('JWT_SECRET', '');

    expect(() => loadEnv()).toThrow(
      'JWT_SECRET must be set to at least 32 characters in production.'
    );

    vi.stubEnv('JWT_SECRET', 'too-short-secret');

    expect(() => loadEnv()).toThrow(
      'JWT_SECRET must be set to at least 32 characters in production.'
    );
  });

  it('accepts a 32-character production JWT secret and an absolute database path', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('JWT_SECRET', '12345678901234567890123456789012');
    const databasePath = path.resolve(
      path.parse(process.cwd()).root,
      'app',
      'data',
      'events.db'
    );
    vi.stubEnv('DATABASE_PATH', databasePath);

    const config = loadEnv();

    expect(config.jwtSecret).toHaveLength(32);
    expect(config.databasePath).toBe(databasePath);
  });
});
