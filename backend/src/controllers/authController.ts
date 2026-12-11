import type { NextFunction, Request, Response } from 'express';
import type { AuthService } from '../services/authService.js';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { UnauthorizedError } from '../utils/errors.js';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.authService.register(req.body ?? {});
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.authService.login(req.body ?? {});
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  me = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required');
      }
      const user = this.authService.getProfile(req.user.sub);
      res.status(200).json({ user });
    } catch (err) {
      next(err);
    }
  };
}
