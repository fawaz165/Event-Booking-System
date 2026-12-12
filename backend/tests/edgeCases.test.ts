import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import request from 'supertest';
import { openDatabase } from '../src/db/database.js';
import { seedDatabase } from '../src/db/seed.js';
import { UserRepository } from '../src/repositories/userRepository.js';
import { createTestContext, type TestContext } from './helpers/testDb.js';

describe('Backend Edge Cases, Database Guard, and Seed Idempotency', () => {
  let ctx: TestContext;
  let userToken: string;

  beforeEach(async () => {
    ctx = createTestContext();
    userToken = (await ctx.createUserAndToken()).token;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    ctx.cleanup();
  });

  it('rejects in-memory SQLite database paths', () => {
    expect(() => openDatabase(':memory:')).toThrow(/in-memory/i);
    expect(() => openDatabase('')).toThrow(/required/i);
  });

  it('returns 200 on /api/health', async () => {
    const res = await request(ctx.app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('rejects malformed JSON bodies with 400 INVALID_JSON', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "broken');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_JSON');
  });

  it('rejects non-numeric route IDs and invalid search price ranges with 400', async () => {
    const badEventId = await request(ctx.app)
      .get('/api/events/not-a-number')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badEventId.status).toBe(400);

    const badPriceRange = await request(ctx.app)
      .get('/api/events/search?minPrice=200&maxPrice=50')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badPriceRange.status).toBe(400);

    const badDateRange = await request(ctx.app)
      .get('/api/events/search?startDate=2027-06-20T00:00:00.000Z&endDate=2027-06-10T00:00:00.000Z')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badDateRange.status).toBe(400);
    expect(badDateRange.body.error).toMatch(/startDate|endDate/i);
  });

  it('seeds admin, demo user, and sample events idempotently', async () => {
    await seedDatabase(ctx.db);
    await seedDatabase(ctx.db);

    const loginAdmin = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: 'admin@eventpass.dev', password: 'Admin@1234' });
    expect(loginAdmin.status).toBe(200);
    expect(loginAdmin.body.user.role).toBe('admin');

    const eventsRes = await request(ctx.app)
      .get('/api/events/search?q=Beacon')
      .set('Authorization', `Bearer ${loginAdmin.body.token}`);
    expect(eventsRes.status).toBe(200);
    expect(eventsRes.body.events).toHaveLength(1);
    expect(eventsRes.body.events[0].eventCode).toBe('CONC-2027-NY');
  });

  it('creates only the configured production admin and preserves its password across restarts', async () => {
    const options = {
      isProduction: true,
      initialAdminEmail: 'ops@example.com',
      initialAdminPassword: 'InitialStrongPass123!'
    };
    await seedDatabase(ctx.db, options);
    await seedDatabase(ctx.db, { ...options, initialAdminPassword: 'ChangedPassword123!' });

    const userRepo = new UserRepository(ctx.db);
    expect(userRepo.hasAdmin()).toBe(true);
    expect(userRepo.findByEmail('ops@example.com')?.passwordHash).not.toBe(
      options.initialAdminPassword
    );
    expect(userRepo.findByEmail('admin@eventpass.dev')).toBeNull();
    expect(userRepo.findByEmail('alex@eventpass.dev')).toBeNull();

    const originalPasswordLogin = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: options.initialAdminEmail, password: options.initialAdminPassword });
    const changedPasswordLogin = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: options.initialAdminEmail, password: 'ChangedPassword123!' });

    expect(originalPasswordLogin.status).toBe(200);
    expect(originalPasswordLogin.body.user.role).toBe('admin');
    expect(changedPasswordLogin.status).toBe(401);

    const eventsRes = await request(ctx.app)
      .get('/api/events/search?q=Beacon')
      .set('Authorization', `Bearer ${originalPasswordLogin.body.token}`);
    expect(eventsRes.status).toBe(200);
    expect(eventsRes.body.events).toHaveLength(1);
  });

  it('requires initial admin credentials only when production has no admin', async () => {
    await expect(seedDatabase(ctx.db, { isProduction: true })).rejects.toThrow(
      /INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD/
    );

    await ctx.createAdminAndToken();
    await expect(seedDatabase(ctx.db, { isProduction: true })).resolves.toBeUndefined();
  });

  it('uses production seeding rules when called without explicit options', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('JWT_SECRET', 'production-test-jwt-secret-with-at-least-32-characters');
    vi.stubEnv('INITIAL_ADMIN_EMAIL', 'configured@example.com');
    vi.stubEnv('INITIAL_ADMIN_PASSWORD', 'ConfiguredAdminPassword123!');

    await seedDatabase(ctx.db);

    const userRepo = new UserRepository(ctx.db);
    expect(userRepo.hasAdmin()).toBe(true);
    expect(userRepo.findByEmail('configured@example.com')).not.toBeNull();
    expect(userRepo.findByEmail('admin@eventpass.dev')).toBeNull();
    expect(userRepo.findByEmail('alex@eventpass.dev')).toBeNull();
  });
});
