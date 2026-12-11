import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createTestContext, type TestContext } from './helpers/testDb.js';

describe('Authentication API (/api/auth)', () => {
  let ctx: TestContext;

  beforeEach(() => {
    ctx = createTestContext();
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user with valid details and returns a JWT without passwordHash', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/register')
        .send({
          name: 'Alice Johnson',
          email: 'Alice@Example.com ',
          password: 'Password123!'
        });

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'user'
      });
      expect(res.body.user.id).toEqual(expect.any(Number));
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(res.body.user.password).toBeUndefined();
    });

    it('prevents privilege escalation when role=admin is passed in registration body', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/register')
        .send({
          name: 'Sneaky User',
          email: 'sneaky@example.com',
          password: 'Password123!',
          role: 'admin'
        });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
    });

    it('rejects duplicate email registration with 409 Conflict', async () => {
      await request(ctx.app)
        .post('/api/auth/register')
        .send({
          name: 'Alice',
          email: 'alice@example.com',
          password: 'Password123!'
        });

      const res = await request(ctx.app)
        .post('/api/auth/register')
        .send({
          name: 'Alice Clone',
          email: 'ALICE@example.com',
          password: 'AnotherPassword123!'
        });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already registered|exists/i);
    });

    it('rejects invalid email, short password, or missing name with 400 Bad Request', async () => {
      const badEmail = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Alice', email: 'not-an-email', password: 'Password123!' });
      expect(badEmail.status).toBe(400);

      const shortPass = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Alice', email: 'alice@example.com', password: '123' });
      expect(shortPass.status).toBe(400);

      const missingName = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: ' ', email: 'alice@example.com', password: 'Password123!' });
      expect(missingName.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(ctx.app)
        .post('/api/auth/register')
        .send({
          name: 'Bob Builder',
          email: 'bob@example.com',
          password: 'SecretPassword123'
        });
    });

    it('logs in an existing user with valid credentials and returns JWT', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({
          email: 'BOB@example.com',
          password: 'SecretPassword123'
        });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        name: 'Bob Builder',
        email: 'bob@example.com',
        role: 'user'
      });
    });

    it('rejects login with incorrect password with 401 Unauthorized', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({
          email: 'bob@example.com',
          password: 'WrongPassword'
        });

      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/invalid/i);
    });

    it('rejects login for non-existent user with 401 Unauthorized', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({
          email: 'nobody@example.com',
          password: 'SecretPassword123'
        });

      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/invalid/i);
    });

    it('rejects login with missing credentials with 400 Bad Request', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: 'bob@example.com' });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns the authenticated user profile when given a valid Bearer token', async () => {
      const regRes = await request(ctx.app)
        .post('/api/auth/register')
        .send({
          name: 'Carol Danvers',
          email: 'carol@example.com',
          password: 'Password123!'
        });

      const res = await request(ctx.app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${regRes.body.token}`);

      expect(res.status).toBe(200);
      expect(res.body.user).toMatchObject({
        name: 'Carol Danvers',
        email: 'carol@example.com',
        role: 'user'
      });
    });

    it('rejects missing or invalid tokens with 401 Unauthorized', async () => {
      const noToken = await request(ctx.app).get('/api/auth/me');
      expect(noToken.status).toBe(401);

      const badToken = await request(ctx.app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(badToken.status).toBe(401);
    });
  });
});
