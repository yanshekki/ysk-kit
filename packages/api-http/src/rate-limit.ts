import { AppError } from '@ysk-kit/domain-kernel';

export type RateLimitPathLimit = {
  max: number;
  windowMs?: number;
};

export type RateLimitOpts = {
  windowMs: number;
  max: number;
  skipPath?: (path: string) => boolean;
  pathLimits?: Record<string, RateLimitPathLimit>;
};

export const clientIp = (
  forwarded: string | string[] | undefined,
  remote: string | undefined,
  trustProxy = false,
): string => {
  if (trustProxy) {
    const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
    const first = raw?.split(',')[0]?.trim();
    if (first && first.length > 0) return first;
  }
  return remote ?? 'unknown';
};

export const isRateLimitSkipped = (path: string): boolean =>
  path === '/metrics' || path === '/health' || path === '/ready';

/** Minimal Redis surface so the HTTP package does not import ioredis. */
export type RateLimitRedis = {
  incr(key: string): Promise<number>;
  pexpire(key: string, milliseconds: number): Promise<unknown>;
};

export type RateLimiter = {
  check(ip: string, path: string): void | Promise<void>;
};

const DEFAULT_OTP_PATH_LIMITS: Record<string, RateLimitPathLimit> = {
  '/v1/auth/otp/request': { max: 10 },
  '/v1/auth/otp/verify': { max: 10 },
  '/v1/auth/admin/otp/request': { max: 10 },
  '/v1/auth/admin/otp/verify': { max: 10 },
};

export const defaultAuthPathLimits = (): Record<string, RateLimitPathLimit> => ({
  ...DEFAULT_OTP_PATH_LIMITS,
});

export const createMemoryRateLimit = (opts: RateLimitOpts): RateLimiter => {
  const hits = new Map<string, number[]>();
  const skip = opts.skipPath ?? isRateLimitSkipped;

  const consume = (key: string, max: number, windowMs: number): void => {
    const now = Date.now();
    const windowStart = now - windowMs;
    const recent = (hits.get(key) ?? []).filter((at) => at > windowStart);
    if (recent.length >= max) {
      hits.set(key, recent);
      throw new AppError('RATE_LIMITED');
    }
    recent.push(now);
    hits.set(key, recent);
  };

  return {
    check(ip: string, path: string): void {
      if (skip(path)) return;
      consume(ip, opts.max, opts.windowMs);
      const pathCfg = opts.pathLimits?.[path];
      if (pathCfg) consume(`${ip}:${path}`, pathCfg.max, pathCfg.windowMs ?? opts.windowMs);
    },
  };
};

/** Fixed window shared across API processes. Used when `REDIS_URL` is set. */
export const createRedisRateLimit = (
  opts: RateLimitOpts & { redis: RateLimitRedis; now?: () => number; prefix?: string },
): RateLimiter => {
  const skip = opts.skipPath ?? isRateLimitSkipped;
  const prefix = opts.prefix ?? 'ysk-rl';
  const consume = async (key: string, max: number, windowMs: number): Promise<void> => {
    const now = (opts.now ?? Date.now)();
    const bucket = Math.floor(now / windowMs);
    const redisKey = `${prefix}:${key}:${bucket}`;
    const count = await opts.redis.incr(redisKey);
    if (count === 1) await opts.redis.pexpire(redisKey, windowMs);
    if (count > max) throw new AppError('RATE_LIMITED');
  };
  return {
    async check(ip: string, path: string): Promise<void> {
      if (skip(path)) return;
      await consume(ip, opts.max, opts.windowMs);
      const pathCfg = opts.pathLimits?.[path];
      if (pathCfg) {
        await consume(`${ip}:${path}`, pathCfg.max, pathCfg.windowMs ?? opts.windowMs);
      }
    },
  };
};

export const createRateLimit = (opts: RateLimitOpts & { redis?: RateLimitRedis }): RateLimiter => {
  if (opts.redis) {
    return createRedisRateLimit({
      windowMs: opts.windowMs,
      max: opts.max,
      redis: opts.redis,
      ...(opts.skipPath ? { skipPath: opts.skipPath } : {}),
      ...(opts.pathLimits ? { pathLimits: opts.pathLimits } : {}),
    });
  }
  return createMemoryRateLimit(opts);
};
