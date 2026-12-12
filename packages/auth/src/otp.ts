import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { hashRefresh } from './refresh.js';

export const newOtpCode = (): string => String(randomInt(0, 1_000_000)).padStart(6, '0');

/** HMAC-SHA256 when a pepper is provided; legacy unsalted SHA-256 otherwise. */
export const hashOtp = (code: string, pepper?: string): string => {
  if (pepper && pepper.length > 0) {
    return createHmac('sha256', pepper).update(code).digest('hex');
  }
  return hashRefresh(code);
};

const hexEqual = (left: string, right: string): boolean => {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
};

/** Accepts HMAC-pepper hashes and unexpired legacy SHA-256 rows. */
export const otpMatches = (stored: string, code: string, pepper?: string): boolean => {
  const hmac = hashOtp(code, pepper);
  if (hexEqual(stored, hmac)) return true;
  if (pepper && pepper.length > 0 && hexEqual(stored, hashRefresh(code))) return true;
  return false;
};
