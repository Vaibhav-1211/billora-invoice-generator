import { Request, Response, Router } from 'express';
import { signAuthToken, TOKEN_TTL_SECONDS, verifyPassword } from '../utils/auth';

const router = Router();

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_ATTEMPTS = 5;

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const loginAttempts = new Map<string, RateLimitEntry>();

function getClientIp(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function checkLoginRateLimit(ip: string, now: number): { allowed: boolean; retryAfterSeconds?: number } {
  // Opportunistically prune expired entries to keep the map bounded
  if (loginAttempts.size > 1000) {
    for (const [key, entry] of loginAttempts.entries()) {
      if (now >= entry.resetAt) {
        loginAttempts.delete(key);
      }
    }
  }

  const existing = loginAttempts.get(ip);
  if (!existing || now >= existing.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true };
  }

  if (existing.count >= RATE_LIMIT_MAX_ATTEMPTS) {
    const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return { allowed: false, retryAfterSeconds };
  }

  existing.count += 1;
  return { allowed: true };
}

router.post('/login', (req: Request, res: Response): void => {
  const now = Date.now();
  const ip = getClientIp(req);
  const rateCheck = checkLoginRateLimit(ip, now);

  if (!rateCheck.allowed) {
    res.setHeader('Retry-After', String(rateCheck.retryAfterSeconds ?? 900));
    res.status(429).json({ error: 'Too many login attempts. Please try again later.' });
    return;
  }

  const appPassword = process.env.APP_PASSWORD;
  const authSecret = process.env.AUTH_SECRET;
  if (!appPassword || !authSecret) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  const candidate = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!candidate || !verifyPassword(candidate, appPassword)) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  const token = signAuthToken(authSecret, TOKEN_TTL_SECONDS);
  res.json({ token, expiresIn: TOKEN_TTL_SECONDS });
});

export default router;
