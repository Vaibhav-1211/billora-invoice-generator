import crypto from 'crypto';

export const TOKEN_TTL_SECONDS = 12 * 60 * 60; // 12 hours

export interface AuthTokenPayload {
  sub: string;
  iat: number;
  exp: number;
}

/**
 * Constant-time password comparison using SHA-256 digests so lengths are never leaked.
 */
export function verifyPassword(candidate: string, expected: string): boolean {
  const candidateHash = crypto.createHash('sha256').update(candidate).digest();
  const expectedHash = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(candidateHash, expectedHash);
}

/**
 * Signs a 12-hour HMAC-SHA256 Bearer token using Node's built-in crypto module.
 */
export function signAuthToken(secret: string, ttlSeconds = TOKEN_TTL_SECONDS): string {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      sub: 'billora-workspace',
      iat: now,
      exp: now + ttlSeconds,
    } satisfies AuthTokenPayload)
  ).toString('base64url');

  const signingInput = `${header}.${payload}`;
  const signature = crypto.createHmac('sha256', secret).update(signingInput).digest('base64url');
  return `${signingInput}.${signature}`;
}

/**
 * Verifies signature and expiry of an HMAC-SHA256 token. Returns payload or null.
 */
export function verifyAuthToken(token: string, secret: string): AuthTokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3 || parts.some((p) => p.length === 0)) {
      return null;
    }

    const [headerB64, payloadB64, signatureB64] = parts;
    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8')) as {
      alg?: unknown;
      typ?: unknown;
    };
    if (header.alg !== 'HS256' || header.typ !== 'JWT') {
      return null;
    }

    const signingInput = `${headerB64}.${payloadB64}`;
    const expectedSig = crypto.createHmac('sha256', secret).update(signingInput).digest();
    const providedSig = Buffer.from(signatureB64, 'base64url');

    if (
      providedSig.length !== expectedSig.length ||
      !crypto.timingSafeEqual(providedSig, expectedSig) ||
      providedSig.toString('base64url') !== signatureB64
    ) {
      return null;
    }

    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as Partial<AuthTokenPayload>;
    if (typeof payload.sub !== 'string' || typeof payload.iat !== 'number' || typeof payload.exp !== 'number') {
      return null;
    }

    const now = Math.floor(Date.now() / 1000);
    if (now >= payload.exp) {
      return null;
    }

    return payload as AuthTokenPayload;
  } catch {
    return null;
  }
}
