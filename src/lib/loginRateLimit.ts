const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

type Entry = { count: number; firstAttempt: number; lockedUntil: number };

// In-memory only: resets on server restart and isn't shared across instances
// in a multi-instance/serverless deployment. Good enough as a first line of
// defense against casual brute-forcing on a single-instance Node server.
const attempts = new Map<string, Entry>();

export function isLockedOut(key: string): { locked: boolean; retryAfterMs: number } {
  const entry = attempts.get(key);
  if (!entry) return { locked: false, retryAfterMs: 0 };

  const now = Date.now();
  if (entry.lockedUntil > now) {
    return { locked: true, retryAfterMs: entry.lockedUntil - now };
  }

  if (now - entry.firstAttempt > WINDOW_MS) {
    attempts.delete(key);
  }

  return { locked: false, retryAfterMs: 0 };
}

export function recordFailedAttempt(key: string): void {
  const now = Date.now();
  const entry = attempts.get(key);

  if (!entry || now - entry.firstAttempt > WINDOW_MS) {
    attempts.set(key, { count: 1, firstAttempt: now, lockedUntil: 0 });
    return;
  }

  entry.count += 1;
  if (entry.count >= MAX_ATTEMPTS) {
    entry.lockedUntil = now + WINDOW_MS;
  }
}

export function clearAttempts(key: string): void {
  attempts.delete(key);
}
