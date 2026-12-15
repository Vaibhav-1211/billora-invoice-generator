import { NextFunction, Request, Response } from 'express';
import { verifyAuthToken } from '../utils/auth';

export function isAuthEnabled(): boolean {
  if (process.env.NODE_ENV === 'production') {
    return true;
  }
  return Boolean(process.env.APP_PASSWORD && process.env.AUTH_SECRET);
}

/**
 * Requires `Authorization: Bearer <token>` on every /api route except /api/auth/login
 * whenever auth is active (always in production; in development only when APP_PASSWORD and AUTH_SECRET are set).
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!isAuthEnabled()) {
    next();
    return;
  }

  if (req.path === '/auth/login') {
    next();
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const secret = process.env.AUTH_SECRET || '';
  if (!token || !secret || !verifyAuthToken(token, secret)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  next();
}
