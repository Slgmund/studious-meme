import { nanoid } from 'nanoid';
import crypto from 'crypto';

/**
 * Generate a session ID for tracking user sessions without authentication.
 */
export function generateSessionId(): string {
  return nanoid(32);
}

/**
 * Generate a render job ID.
 */
export function generateJobId(): string {
  return nanoid(16);
}

/**
 * Generate an API key and its hash for storage.
 */
export function generateApiKey(): { key: string; hash: string } {
  const key = `burncap_${nanoid(32)}`;
  const hash = crypto.createHash('sha256').update(key).digest('hex');
  return { key, hash };
}

/**
 * Hash an API key for comparison.
 */
export function hashApiKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex');
}

/**
 * Generate a download token for shareable links.
 */
export function generateDownloadToken(): string {
  return nanoid(32);
}

/**
 * Calculate download token expiry (24 hours from now).
 */
export function getDownloadTokenExpiry(): Date {
  const expiry = new Date();
  expiry.setHours(expiry.getHours() + 24);
  return expiry;
}

/**
 * Check if a download token is still valid.
 */
export function isDownloadTokenValid(expiry: Date | null): boolean {
  if (!expiry) return false;
  return new Date() < expiry;
}

/**
 * Parse a JSON string safely.
 */
export function safeJsonParse<T>(json: string, fallback: T): T {
  try {
    return JSON.parse(json);
  } catch {
    return fallback;
  }
}

/**
 * Convert decimal string to number (for volume levels).
 */
export function parseDecimal(value: string | number): number {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return Math.max(0, Math.min(1, num)); // Clamp between 0 and 1
}
