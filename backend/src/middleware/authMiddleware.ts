import type { NextFunction, Request, Response } from 'express';
import type { AuthService } from '../services/authService.js';
import type { JwtUserPayload } from '../types/domain.js';
import { ForbiddenError, UnauthorizedError } from '../utils/errors.js';

export interface AuthenticatedRequest extends Request {
  user?: JwtUserPayload;
}

export function createAuthMiddleware(authService: AuthService) {
  const requireAuth = (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction
  ): void => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      next(new UnauthorizedError('Missing or malformed Authorization header'));
      return;
    }

    const token = header.slice('Bearer '.length).trim();
    if (!token) {
      next(new UnauthorizedError('Missing authentication token'));
      return;
    }

    try {
      req.user = authService.verifyToken(token);
      next();
    } catch (err) {
      next(err);
    }
  };

  const requireAdmin = (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction
  ): void => {
    if (!req.user) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }
    if (req.user.role !== 'admin') {
      next(new ForbiddenError('Admin privileges are required for this action'));
      return;
    }
    next();
  };

  return { requireAuth, requireAdmin };
}
