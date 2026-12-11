import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import type { EventRecord } from '../types/domain.js';

interface EventRow {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

export interface EventSearchFilters {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
  nowIso: string;
}

export function mapEventRow(row: EventRow): EventRecord {
  return {
    id: Number(row.id),
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time,
    ticketPrice: Number(row.ticket_price),
    seatsAvailable: Number(row.seats_available),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export class EventRepository {
  constructor(private readonly db: DatabaseSync) {}

  findById(id: number): EventRecord | null {
    const stmt = this.db.prepare(
      `SELECT id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
       FROM events WHERE id = ?`
    );
    const row = stmt.get(id) as EventRow | undefined;
    return row ? mapEventRow(row) : null;
  }

  findByEventCode(eventCode: string): EventRecord | null {
    const stmt = this.db.prepare(
      `SELECT id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
       FROM events WHERE LOWER(event_code) = LOWER(?)`
    );
    const row = stmt.get(eventCode) as EventRow | undefined;
    return row ? mapEventRow(row) : null;
  }

  listAll(options: { includePast?: boolean; nowIso: string }): EventRecord[] {
    const whereClause = options.includePast ? '' : 'WHERE date_time > ?';
    const sql = `
      SELECT id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
      FROM events
      ${whereClause}
      ORDER BY date_time ASC
    `;
    const stmt = this.db.prepare(sql);
    const rows = (options.includePast ? stmt.all() : stmt.all(options.nowIso)) as unknown as EventRow[];
    return rows.map(mapEventRow);
  }

  search(filters: EventSearchFilters): EventRecord[] {
    const conditions: string[] = [];
    const params: SQLInputValue[] = [];

    if (!filters.includePast) {
      conditions.push('date_time > ?');
      params.push(filters.nowIso);
    }
    if (filters.q) {
      const pattern = `%${filters.q}%`;
      conditions.push('(LOWER(name) LIKE LOWER(?) OR LOWER(venue) LIKE LOWER(?) OR LOWER(event_code) LIKE LOWER(?))');
      params.push(pattern, pattern, pattern);
    }
    if (filters.name) {
      conditions.push('LOWER(name) LIKE LOWER(?)');
      params.push(`%${filters.name}%`);
    }
    if (filters.venue) {
      conditions.push('LOWER(venue) LIKE LOWER(?)');
      params.push(`%${filters.venue}%`);
    }
    if (filters.category && filters.category.toLowerCase() !== 'all') {
      conditions.push('LOWER(category) = LOWER(?)');
      params.push(filters.category);
    }
    if (filters.startDate) {
      conditions.push('date_time >= ?');
      params.push(filters.startDate);
    }
    if (filters.endDate) {
      conditions.push('date_time <= ?');
      params.push(filters.endDate);
    }
    if (filters.minPrice !== undefined) {
      conditions.push('ticket_price >= ?');
      params.push(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      conditions.push('ticket_price <= ?');
      params.push(filters.maxPrice);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
      FROM events
      ${whereSql}
      ORDER BY date_time ASC
    `;
    const stmt = this.db.prepare(sql);
    const rows = stmt.all(...params) as unknown as EventRow[];
    return rows.map(mapEventRow);
  }

  create(params: {
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
    ticketPrice: number;
    seatsAvailable: number;
  }): EventRecord {
    const stmt = this.db.prepare(
      `INSERT INTO events (event_code, name, venue, category, date_time, ticket_price, seats_available)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    const result = stmt.run(
      params.eventCode,
      params.name,
      params.venue,
      params.category,
      params.dateTime,
      params.ticketPrice,
      params.seatsAvailable
    );
    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to load created event');
    }
    return created;
  }

  update(
    id: number,
    fields: {
      eventCode: string;
      name: string;
      venue: string;
      category: string;
      dateTime: string;
      ticketPrice: number;
      seatsAvailable: number;
    }
  ): EventRecord {
    const stmt = this.db.prepare(
      `UPDATE events
       SET event_code = ?, name = ?, venue = ?, category = ?, date_time = ?,
           ticket_price = ?, seats_available = ?, updated_at = datetime('now')
       WHERE id = ?`
    );
    stmt.run(
      fields.eventCode,
      fields.name,
      fields.venue,
      fields.category,
      fields.dateTime,
      fields.ticketPrice,
      fields.seatsAvailable,
      id
    );
    const updated = this.findById(id);
    if (!updated) {
      throw new Error('Failed to load updated event');
    }
    return updated;
  }

  delete(id: number): boolean {
    const stmt = this.db.prepare('DELETE FROM events WHERE id = ?');
    const result = stmt.run(id);
    return Number(result.changes) > 0;
  }
}
