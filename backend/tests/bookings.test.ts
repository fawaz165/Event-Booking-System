import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createTestContext, type TestContext } from './helpers/testDb.js';

function futureIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(hoursAgo: number): string {
  return new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString();
}

describe('Bookings & Seat Management API', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;
  let userId: number;
  let otherUserToken: string;
  let upcomingEventId: number;
  let pastEventId: number;

  beforeEach(async () => {
    ctx = createTestContext();
    adminToken = (await ctx.createAdminAndToken()).token;
    const user = await ctx.createUserAndToken({ email: 'buyer@example.com' });
    userToken = user.token;
    userId = user.userId;
    otherUserToken = (await ctx.createUserAndToken({ email: 'other@example.com' })).token;

    const upcomingRes = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'LIVE-01',
        name: 'Midnight Electronic',
        venue: 'Red Rocks',
        category: 'concert',
        dateTime: futureIso(7),
        ticketPrice: 55.25,
        seatsAvailable: 10
      });
    upcomingEventId = upcomingRes.body.event.id;

    const pastRes = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'OLD-01',
        name: 'Yesterday Keynote',
        venue: 'Main Hall',
        category: 'conference',
        dateTime: pastIso(2),
        ticketPrice: 30,
        seatsAvailable: 20
      });
    pastEventId = pastRes.body.event.id;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, stores totalPrice at booking time, and decrements seatsAvailable', async () => {
      const bookRes = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.booking).toMatchObject({
        id: expect.any(Number),
        userId,
        eventId: upcomingEventId,
        tickets: 3,
        totalPrice: 165.75,
        status: 'confirmed'
      });
      expect(bookRes.body.booking.bookedAt).toEqual(expect.any(String));
      expect(bookRes.body.event.seatsAvailable).toBe(7);

      // Update event price afterwards; booking totalPrice must remain historical.
      await request(ctx.app)
        .put(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 99 });

      const myBookings = await request(ctx.app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);
      expect(myBookings.status).toBe(200);
      expect(myBookings.body.bookings[0].totalPrice).toBe(165.75);
    });

    it('rejects non-integer, zero, or negative ticket counts without changing seatsAvailable', async () => {
      for (const badTickets of [0, -2, 1.5, '2', null]) {
        const res = await request(ctx.app)
          .post(`/api/events/${upcomingEventId}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: badTickets });

        expect(res.status).toBe(400);
      }

      const eventRes = await request(ctx.app)
        .get(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventRes.body.event.seatsAvailable).toBe(10);
    });

    it('rejects booking more tickets than seats available without changing seatsAvailable', async () => {
      const res = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 11 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/seats|available|exceed/i);

      const eventRes = await request(ctx.app)
        .get(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventRes.body.event.seatsAvailable).toBe(10);
    });

    it('rejects booking a past event with 400 Bad Request', async () => {
      const res = await request(ctx.app)
        .post(`/api/events/${pastEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past|started/i);
    });

    it('returns 404 when booking a non-existent event', async () => {
      const res = await request(ctx.app)
        .post('/api/events/99999/book')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(404);
    });

    it('prevents overselling when concurrent booking requests race for limited seats', async () => {
      const scarceRes = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'RACE-01',
          name: 'Intimate Acoustic Set',
          venue: 'Studio B',
          category: 'concert',
          dateTime: futureIso(12),
          ticketPrice: 40,
          seatsAvailable: 5
        });
      const scarceEventId = scarceRes.body.event.id;

      const responses = await Promise.all([
        request(ctx.app)
          .post(`/api/events/${scarceEventId}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: 2 }),
        request(ctx.app)
          .post(`/api/events/${scarceEventId}/book`)
          .set('Authorization', `Bearer ${otherUserToken}`)
          .send({ tickets: 2 }),
        request(ctx.app)
          .post(`/api/events/${scarceEventId}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: 2 }),
        request(ctx.app)
          .post(`/api/events/${scarceEventId}/book`)
          .set('Authorization', `Bearer ${otherUserToken}`)
          .send({ tickets: 2 })
      ]);

      const successes = responses.filter((r) => r.status === 201);
      const rejections = responses.filter((r) => r.status === 400);
      expect(successes).toHaveLength(2);
      expect(rejections).toHaveLength(2);

      const finalEventRes = await request(ctx.app)
        .get(`/api/events/${scarceEventId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(finalEventRes.body.event.seatsAvailable).toBe(1);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows admin to add seats and updates seatsAvailable', async () => {
      const res = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.event.seatsAvailable).toBe(60);
    });

    it('forbids non-admin users from adding seats (403)', async () => {
      const res = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 25 });

      expect(res.status).toBe(403);
    });

    it('rejects invalid seat counts (0, negative, float) with 400', async () => {
      for (const badSeats of [0, -5, 2.5]) {
        const res = await request(ctx.app)
          .post(`/api/events/${upcomingEventId}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats: badSeats });
        expect(res.status).toBe(400);
      }
    });
  });

  describe('GET /api/bookings/me and POST /api/bookings/:id/cancel', () => {
    it('returns only the logged-in user bookings with event details', async () => {
      await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({ tickets: 1 });

      const res = await request(ctx.app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.bookings).toHaveLength(1);
      expect(res.body.bookings[0]).toMatchObject({
        tickets: 2,
        status: 'confirmed',
        event: {
          id: upcomingEventId,
          eventCode: 'LIVE-01',
          name: 'Midnight Electronic'
        }
      });
    });

    it('cancels a booking, restores seats, and rejects cancelling twice', async () => {
      const bookRes = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id;

      const cancelRes = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');
      expect(cancelRes.body.booking.cancelledAt).toEqual(expect.any(String));

      const eventRes = await request(ctx.app)
        .get(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventRes.body.event.seatsAvailable).toBe(10);

      const secondCancel = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(secondCancel.status).toBe(409);
      expect(secondCancel.body.error).toMatch(/already cancelled/i);
    });

    it('forbids another user (or admin who did not make it) from cancelling someone else booking', async () => {
      const bookRes = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.booking.id;

      const otherCancel = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`);
      expect(otherCancel.status).toBe(403);

      const adminCancel = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminCancel.status).toBe(403);
    });

    it('rejects cancelling a booking after the event has already started', async () => {
      const soonEventRes = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'SOON-01',
          name: 'Soon Concert',
          venue: 'Club A',
          category: 'concert',
          dateTime: futureIso(1),
          ticketPrice: 50,
          seatsAvailable: 10
        });
      const soonEventId = soonEventRes.body.event.id;

      const bookRes = await request(ctx.app)
        .post(`/api/events/${soonEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.booking.id;

      // Move event dateTime into the past directly in DB to simulate time passing after booking.
      ctx.db
        .prepare('UPDATE events SET date_time = ? WHERE id = ?')
        .run(pastIso(1), soonEventId);

      const cancelRes = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.error).toMatch(/started|past/i);
    });
  });
});
