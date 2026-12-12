import { describe, expect, it } from 'vitest';
import {
  apiListenHost,
  llmQuotaFromEnv,
  loadServerEnv,
  otpAutoCreateEnabled,
  PublicConfigSchema,
} from './index.js';

describe('config', () => {
  it('loads server env', () => {
    const env = loadServerEnv({
      DATABASE_URL: 'mysql://ysk:ysk@localhost:3306/ysk_kit',
      JWT_SECRET: 'change-me-in-dev-only',
    });
    expect(env.API_PORT).toBe(3001);
    expect(env.NODE_ENV).toBe('development');
    expect(env.RATE_LIMIT_MAX).toBe(300);
    expect(env.RATE_LIMIT_WINDOW_MS).toBe(60_000);
    expect(env.LLM_QUOTA_MAX).toBe(60);
    expect(env.LLM_QUOTA_WINDOW_MS).toBe(3_600_000);
    expect(env.LLM_SYSTEM_PROMPT.length).toBeGreaterThan(0);
    expect(env.LOG_LEVEL).toBeUndefined();
    expect(env.API_HOST).toBeUndefined();
    expect(otpAutoCreateEnabled(env)).toBe(true);
    expect(apiListenHost(env)).toBe('0.0.0.0');
  });

  it('keeps 0.0.0.0 when API_HOST is empty, including production', () => {
    const env = loadServerEnv({
      NODE_ENV: 'production',
      DATABASE_URL: 'mysql://ysk:ysk@localhost:3306/ysk_kit',
      JWT_SECRET: 'p'.repeat(32),
    });
    expect(apiListenHost(env)).toBe('0.0.0.0');
    expect(
      apiListenHost(
        loadServerEnv({
          NODE_ENV: 'production',
          DATABASE_URL: 'mysql://ysk:ysk@localhost:3306/ysk_kit',
          JWT_SECRET: 'p'.repeat(32),
          API_HOST: '127.0.0.1',
        }),
      ),
    ).toBe('127.0.0.1');
    expect(
      apiListenHost(
        loadServerEnv({
          NODE_ENV: 'production',
          DATABASE_URL: 'mysql://ysk:ysk@localhost:3306/ysk_kit',
          JWT_SECRET: 'p'.repeat(32),
          API_HOST: '0.0.0.0',
        }),
      ),
    ).toBe('0.0.0.0');
  });

  it('disables OTP auto-create when OTP_AUTO_CREATE is 0', () => {
    const env = loadServerEnv({
      DATABASE_URL: 'mysql://ysk:ysk@localhost:3306/ysk_kit',
      JWT_SECRET: 'change-me-in-dev-only',
      OTP_AUTO_CREATE: '0',
    });
    expect(otpAutoCreateEnabled(env)).toBe(false);
  });

  it('loads LOG_LEVEL when set', () => {
    const env = loadServerEnv({
      DATABASE_URL: 'mysql://ysk:ysk@localhost:3306/ysk_kit',
      JWT_SECRET: 'change-me-in-dev-only',
      LOG_LEVEL: 'warn',
    });
    expect(env.LOG_LEVEL).toBe('warn');
  });

  it('disables the LLM quota when LLM_QUOTA_MAX is 0', () => {
    const env = loadServerEnv({
      DATABASE_URL: 'mysql://ysk:ysk@localhost:3306/ysk_kit',
      JWT_SECRET: 'change-me-in-dev-only',
      LLM_QUOTA_MAX: '0',
    });
    expect(llmQuotaFromEnv(env)).toBeUndefined();
  });

  it('rejects invalid public urls', () => {
    expect(() => PublicConfigSchema.parse({ apiPublicUrl: 'nope' })).toThrow();
  });

  it('rejects the development JWT secret and short secrets in production', () => {
    const base = { NODE_ENV: 'production', DATABASE_URL: 'mysql://ysk:ysk@localhost:3306/ysk_kit' };
    expect(() => loadServerEnv({ ...base, JWT_SECRET: 'change-me-in-dev-only' })).toThrow(
      /JWT_SECRET/,
    );
    expect(() => loadServerEnv({ ...base, JWT_SECRET: 'short-but-over-8' })).toThrow(/JWT_SECRET/);
    const env = loadServerEnv({ ...base, JWT_SECRET: 'p'.repeat(32) });
    expect(env.JWT_SECRET).toHaveLength(32);
  });

  it('rejects RATE_LIMIT_MAX=0 in production', () => {
    expect(() =>
      loadServerEnv({
        NODE_ENV: 'production',
        DATABASE_URL: 'mysql://ysk:ysk@localhost:3306/ysk_kit',
        JWT_SECRET: 'p'.repeat(32),
        RATE_LIMIT_MAX: '0',
      }),
    ).toThrow(/RATE_LIMIT_MAX/);
  });

  it('rejects LLM_QUOTA_MAX=0 in production', () => {
    expect(() =>
      loadServerEnv({
        NODE_ENV: 'production',
        DATABASE_URL: 'mysql://ysk:ysk@localhost:3306/ysk_kit',
        JWT_SECRET: 'p'.repeat(32),
        LLM_QUOTA_MAX: '0',
      }),
    ).toThrow(/LLM_QUOTA_MAX/);
  });
});
