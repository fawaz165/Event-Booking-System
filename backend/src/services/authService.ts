import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserRepository, toPublicUser } from '../repositories/userRepository.js';
import type { JwtUserPayload, PublicUser } from '../types/domain.js';
import { ConflictError, UnauthorizedError } from '../utils/errors.js';
import { requireNonEmptyString, validateEmail } from '../utils/validation.js';

export interface AuthResult {
  token: string;
  user: PublicUser;
}

export class AuthService {
  private readonly saltRounds = 10;

  constructor(
    private readonly userRepository: UserRepository,
    private readonly jwtSecret: string
  ) {}

  async register(input: {
    name: unknown;
    email: unknown;
    password: unknown;
  }): Promise<AuthResult> {
    const name = requireNonEmptyString(input.name, 'Name', 2);
    const email = validateEmail(input.email);
    const password = requireNonEmptyString(input.password, 'Password', 6);

    const existing = this.userRepository.findByEmail(email);
    if (existing) {
      throw new ConflictError('Email is already registered');
    }

    const passwordHash = await bcrypt.hash(password, this.saltRounds);
    // Always register public sign-ups as standard 'user' to prevent privilege escalation.
    const user = this.userRepository.create({
      name,
      email,
      passwordHash,
      role: 'user'
    });

    const publicUser = toPublicUser(user);
    return {
      token: this.signToken(publicUser),
      user: publicUser
    };
  }

  async login(input: { email: unknown; password: unknown }): Promise<AuthResult> {
    const email = validateEmail(input.email);
    const password = requireNonEmptyString(input.password, 'Password');

    const user = this.userRepository.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const publicUser = toPublicUser(user);
    return {
      token: this.signToken(publicUser),
      user: publicUser
    };
  }

  getProfile(userId: number): PublicUser {
    const user = this.userRepository.findById(userId);
    if (!user) {
      throw new UnauthorizedError('User account not found');
    }
    return toPublicUser(user);
  }

  verifyToken(token: string): JwtUserPayload {
    try {
      const decoded = jwt.verify(token, this.jwtSecret) as unknown as JwtUserPayload;
      if (!decoded || typeof decoded.sub !== 'number') {
        throw new UnauthorizedError('Invalid authentication token');
      }
      return decoded;
    } catch {
      throw new UnauthorizedError('Invalid or expired authentication token');
    }
  }

  private signToken(user: PublicUser): string {
    const payload: JwtUserPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name
    };
    return jwt.sign(payload, this.jwtSecret, { expiresIn: '24h' });
  }
}
