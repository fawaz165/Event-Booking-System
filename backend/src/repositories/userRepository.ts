import type { DatabaseSync } from 'node:sqlite';
import type { PublicUser, User, UserRole } from '../types/domain.js';

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

function mapUserRow(row: UserRow): User {
  return {
    id: Number(row.id),
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: row.created_at
  };
}

export function toPublicUser(user: User): PublicUser {
  const { passwordHash: _ignored, ...publicUser } = user;
  return publicUser;
}

export class UserRepository {
  constructor(private readonly db: DatabaseSync) {}

  findByEmail(email: string): User | null {
    const stmt = this.db.prepare(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?'
    );
    const row = stmt.get(email) as UserRow | undefined;
    return row ? mapUserRow(row) : null;
  }

  findById(id: number): User | null {
    const stmt = this.db.prepare(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE id = ?'
    );
    const row = stmt.get(id) as UserRow | undefined;
    return row ? mapUserRow(row) : null;
  }

  hasAdmin(): boolean {
    const row = this.db
      .prepare('SELECT 1 AS found FROM users WHERE role = ? LIMIT 1')
      .get('admin');
    return row !== undefined;
  }

  create(params: {
    name: string;
    email: string;
    passwordHash: string;
    role?: UserRole;
  }): User {
    const role: UserRole = params.role ?? 'user';
    const stmt = this.db.prepare(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
    );
    const result = stmt.run(params.name, params.email, params.passwordHash, role);
    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to load created user');
    }
    return created;
  }
}
