import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createTestContext, type TestContext } from './helpers/testDb.js';

function futureIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

describe('Events API (/api/events)', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    ctx = createTestContext();
    adminToken = (await ctx.createAdminAndToken()).token;
    userToken = (await ctx.createUserAndToken()).token;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('Authentication & Authorization', () => {
    it('rejects unauthenticated access to GET /api/events and GET /api/events/search with 401', async () => {
      const listRes = await request(ctx.app).get('/api/events');
      expect(listRes.status).toBe(401);

      const searchRes = await request(ctx.app).get('/api/events/search?name=rock');
      expect(searchRes.status).toBe(401);
    });

    it('forbids non-admin users from creating, updating, or deleting events (403)', async () => {
      const createRes = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'EVT-100',
          name: 'Indie Night',
          venue: 'Club Echo',
          category: 'concert',
          dateTime: futureIso(10),
          ticketPrice: 45,
          seatsAvailable: 100
        });
      expect(createRes.status).toBe(403);

      const updateRes = await request(ctx.app)
        .put('/api/events/1')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked' });
      expect(updateRes.status).toBe(403);

      const deleteRes = await request(ctx.app)
        .delete('/api/events/1')
        .set('Authorization', `Bearer ${userToken}`);
      expect(deleteRes.status).toBe(403);
    });
  });

  describe('POST /api/events', () => {
    it('allows admin to create an event with all required fields', async () => {
      const dateTime = futureIso(15);
      const res = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'conf-2027',
          name: 'Global TypeScript Summit',
          venue: 'Moscone Center',
          category: 'conference',
          dateTime,
          ticketPrice: 199.5,
          seatsAvailable: 300
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        id: expect.any(Number),
        eventCode: 'CONF-2027',
        name: 'Global TypeScript Summit',
        venue: 'Moscone Center',
        category: 'conference',
        dateTime,
        ticketPrice: 199.5,
        seatsAvailable: 300
      });
    });

    it('rejects duplicate eventCode (case-insensitive) with 409 Conflict', async () => {
      await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'ROCK-01',
          name: 'Rock Arena',
          venue: 'Madison Square',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 80,
          seatsAvailable: 200
        });

      const dupRes = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'rock-01',
          name: 'Duplicate Show',
          venue: 'Another Venue',
          category: 'concert',
          dateTime: futureIso(8),
          ticketPrice: 50,
          seatsAvailable: 50
        });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error).toMatch(/event code|already exists/i);
    });

    it('validates negative ticketPrice, non-integer seatsAvailable, and invalid dateTime', async () => {
      const negPrice = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-1',
          name: 'Bad Price',
          venue: 'Hall A',
          category: 'theatre',
          dateTime: futureIso(5),
          ticketPrice: -10,
          seatsAvailable: 20
        });
      expect(negPrice.status).toBe(400);

      const floatSeats = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-2',
          name: 'Float Seats',
          venue: 'Hall A',
          category: 'theatre',
          dateTime: futureIso(5),
          ticketPrice: 20,
          seatsAvailable: 10.5
        });
      expect(floatSeats.status).toBe(400);

      const badDate = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-3',
          name: 'Bad Date',
          venue: 'Hall A',
          category: 'theatre',
          dateTime: 'not-a-date',
          ticketPrice: 20,
          seatsAvailable: 10
        });
      expect(badDate.status).toBe(400);
    });
  });

  describe('GET /api/events and GET /api/events/search', () => {
    beforeEach(async () => {
      const seedEvents = [
        {
          eventCode: 'PAST-01',
          name: 'Yesterday Jazz',
          venue: 'Blue Note',
          category: 'concert',
          dateTime: pastIso(2),
          ticketPrice: 40,
          seatsAvailable: 50
        },
        {
          eventCode: 'CONC-01',
          name: 'Neon Symphony',
          venue: 'Royal Albert Hall',
          category: 'concert',
          dateTime: futureIso(3),
          ticketPrice: 120,
          seatsAvailable: 150
        },
        {
          eventCode: 'CONF-01',
          name: 'AI Builders Conf',
          venue: 'Tech Hub Convention',
          category: 'conference',
          dateTime: futureIso(10),
          ticketPrice: 250,
          seatsAvailable: 500
        },
        {
          eventCode: 'SPRT-01',
          name: 'City Derby Finals',
          venue: 'National Stadium',
          category: 'sports',
          dateTime: futureIso(20),
          ticketPrice: 75,
          seatsAvailable: 1000
        }
      ];

      for (const ev of seedEvents) {
        await request(ctx.app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(ev);
      }
    });

    it('lists only upcoming events ordered chronologically by default', async () => {
      const res = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(3);
      expect(res.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'CONC-01',
        'CONF-01',
        'SPRT-01'
      ]);
    });

    it('supports includePast=true to include past events when requested', async () => {
      const res = await request(ctx.app)
        .get('/api/events?includePast=true')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(4);
    });

    it('searches events by name, venue, category, date range, and price range', async () => {
      const byName = await request(ctx.app)
        .get('/api/events/search?name=symphony')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['CONC-01']);

      const byVenue = await request(ctx.app)
        .get('/api/events/search?venue=stadium')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['SPRT-01']);

      const byCategory = await request(ctx.app)
        .get('/api/events/search?category=CONFERENCE')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['CONF-01']);

      const byPrice = await request(ctx.app)
        .get('/api/events/search?minPrice=70&maxPrice=150')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'CONC-01',
        'SPRT-01'
      ]);

      const start = futureIso(5);
      const end = futureIso(15);
      const byDate = await request(ctx.app)
        .get(`/api/events/search?startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDate.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['CONF-01']);
    });
  });

  describe('PUT /api/events/:id and DELETE /api/events/:id', () => {
    let event1Id: number;
    let event2Id: number;

    beforeEach(async () => {
      const r1 = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-01',
          name: 'Original Show',
          venue: 'Theater 1',
          category: 'theatre',
          dateTime: futureIso(7),
          ticketPrice: 60,
          seatsAvailable: 100
        });
      event1Id = r1.body.event.id;

      const r2 = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-02',
          name: 'Second Show',
          venue: 'Theater 2',
          category: 'theatre',
          dateTime: futureIso(9),
          ticketPrice: 70,
          seatsAvailable: 80
        });
      event2Id = r2.body.event.id;
    });

    it('updates an event while keeping its own eventCode', async () => {
      const res = await request(ctx.app)
        .put(`/api/events/${event1Id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-01',
          name: 'Updated Show Name',
          ticketPrice: 75
        });

      expect(res.status).toBe(200);
      expect(res.body.event).toMatchObject({
        id: event1Id,
        eventCode: 'UPD-01',
        name: 'Updated Show Name',
        ticketPrice: 75
      });
    });

    it('rejects updating an eventCode to one already used by another event (409)', async () => {
      const res = await request(ctx.app)
        .put(`/api/events/${event2Id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'upd-01' });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/event code|already exists/i);
    });

    it('deletes an event and returns 404 when deleting a non-existent event', async () => {
      const delRes = await request(ctx.app)
        .delete(`/api/events/${event1Id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);

      const missingRes = await request(ctx.app)
        .delete(`/api/events/${event1Id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(missingRes.status).toBe(404);
    });
  });
});
