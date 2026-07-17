import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import { env } from './env';
import { hashToken } from './tokens';

type RateLimitScope = 'login' | 'signup' | 'registration' | 'lead' | 'import';

const definitions = {
  login: [10, '10 m'],
  signup: [5, '1 h'],
  registration: [20, '1 m'],
  lead: [60, '1 m'],
  import: [10, '10 m']
} as const;

let redis: Redis | null | undefined;
const limiters = new Map<RateLimitScope, Ratelimit>();

function getRedis() {
  if (redis !== undefined) return redis;
  if (!env.upstashRedisRestUrl || !env.upstashRedisRestToken) {
    redis = null;
    return redis;
  }
  redis = new Redis({ url: env.upstashRedisRestUrl, token: env.upstashRedisRestToken });
  return redis;
}

function getLimiter(scope: RateLimitScope) {
  const existing = limiters.get(scope);
  if (existing) return existing;
  const client = getRedis();
  if (!client) return null;
  const [tokens, duration] = definitions[scope];
  const limiter = new Ratelimit({
    redis: client,
    limiter: Ratelimit.slidingWindow(tokens, duration),
    prefix: `exhibition-solutions:${scope}`
  });
  limiters.set(scope, limiter);
  return limiter;
}

export async function checkRateLimit(request: Request, scope: RateLimitScope) {
  const limiter = getLimiter(scope);
  if (!limiter) return { success: !env.isProduction, reset: 0 };
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const address = forwarded || request.headers.get('x-real-ip') || 'unknown';
  return limiter.limit(hashToken(`${env.authSecret}:${address}`));
}

export function rateLimitResponse(reset: number) {
  const retryAfter = Math.max(1, Math.ceil((reset - Date.now()) / 1000));
  return Response.json(
    { error: 'Too many requests. Please try again shortly.' },
    { status: 429, headers: { 'retry-after': String(retryAfter) } }
  );
}
