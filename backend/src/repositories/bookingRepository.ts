import type { DatabaseSync } from 'node:sqlite';
import type { BookingRecord, BookingStatus, BookingWithEvent } from '../types/domain.js';

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  status: BookingStatus;
  booked_at: string;
  cancelled_at: string | null;
}

interface BookingJoinRow extends BookingRow {
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: string;
  event_date_time: string;
  event_ticket_price: number;
}

function mapBookingRow(row: BookingRow): BookingRecord {
  return {
    id: Number(row.id),
    userId: Number(row.user_id),
    eventId: Number(row.event_id),
    tickets: Number(row.tickets),
    totalPrice: Number(row.total_price),
    status: row.status,
    bookedAt: row.booked_at,
    cancelledAt: row.cancelled_at
  };
}

function mapBookingJoinRow(row: BookingJoinRow): BookingWithEvent {
  return {
    ...mapBookingRow(row),
    event: {
      id: Number(row.event_id),
      eventCode: row.event_code,
      name: row.event_name,
      venue: row.event_venue,
      category: row.event_category,
      dateTime: row.event_date_time,
      ticketPrice: Number(row.event_ticket_price)
    }
  };
}

export class BookingRepository {
  constructor(private readonly db: DatabaseSync) {}

  findById(id: number): BookingRecord | null {
    const stmt = this.db.prepare(
      `SELECT id, user_id, event_id, tickets, total_price, status, booked_at, cancelled_at
       FROM bookings WHERE id = ?`
    );
    const row = stmt.get(id) as BookingRow | undefined;
    return row ? mapBookingRow(row) : null;
  }

  findByUserIdWithEvent(userId: number): BookingWithEvent[] {
    const stmt = this.db.prepare(
      `SELECT b.id, b.user_id, b.event_id, b.tickets, b.total_price, b.status, b.booked_at, b.cancelled_at,
              e.event_code, e.name AS event_name, e.venue AS event_venue,
              e.category AS event_category, e.date_time AS event_date_time,
              e.ticket_price AS event_ticket_price
       FROM bookings b
       INNER JOIN events e ON e.id = b.event_id
       WHERE b.user_id = ?
       ORDER BY b.booked_at DESC, b.id DESC`
    );
    const rows = stmt.all(userId) as unknown as BookingJoinRow[];
    return rows.map(mapBookingJoinRow);
  }

  /**
   * Executes a callback inside an IMMEDIATE SQLite transaction for atomic seat updates.
   */
  runInTransaction<T>(fn: () => T): T {
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      const result = fn();
      this.db.exec('COMMIT;');
      return result;
    } catch (err) {
      try {
        this.db.exec('ROLLBACK;');
      } catch {
        // Ignore rollback errors if transaction already aborted
      }
      throw err;
    }
  }

  decrementSeatsIfAvailable(eventId: number, tickets: number): boolean {
    const stmt = this.db.prepare(
      `UPDATE events
       SET seats_available = seats_available - ?, updated_at = datetime('now')
       WHERE id = ? AND seats_available >= ?`
    );
    const result = stmt.run(tickets, eventId, tickets);
    return Number(result.changes) > 0;
  }

  incrementSeats(eventId: number, seats: number): boolean {
    const stmt = this.db.prepare(
      `UPDATE events
       SET seats_available = seats_available + ?, updated_at = datetime('now')
       WHERE id = ?`
    );
    const result = stmt.run(seats, eventId);
    return Number(result.changes) > 0;
  }

  createBooking(params: {
    userId: number;
    eventId: number;
    tickets: number;
    totalPrice: number;
    bookedAt: string;
  }): BookingRecord {
    const stmt = this.db.prepare(
      `INSERT INTO bookings (user_id, event_id, tickets, total_price, status, booked_at)
       VALUES (?, ?, ?, ?, 'confirmed', ?)`
    );
    const result = stmt.run(
      params.userId,
      params.eventId,
      params.tickets,
      params.totalPrice,
      params.bookedAt
    );
    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to load created booking');
    }
    return created;
  }

  markCancelled(bookingId: number, cancelledAt: string): BookingRecord {
    const stmt = this.db.prepare(
      `UPDATE bookings
       SET status = 'cancelled', cancelled_at = ?
       WHERE id = ? AND status = 'confirmed'`
    );
    const result = stmt.run(cancelledAt, bookingId);
    if (Number(result.changes) === 0) {
      throw new Error('Booking status could not be updated to cancelled');
    }
    const updated = this.findById(bookingId);
    if (!updated) {
      throw new Error('Failed to load cancelled booking');
    }
    return updated;
  }
}
