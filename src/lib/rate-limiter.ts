type Entry = { count: number; resetAt: number };

const store = new Map<string, Entry>();

/**
 * Returns true if the request is allowed, false if rate limit exceeded.
 * Default: 10 requests per IP per hour.
 */
export function checkRateLimit(
  ip: string,
  limit = 10,
  windowMs = 60 * 60 * 1000
): boolean {
  const now = Date.now();
  const entry = store.get(ip);

  if (!entry || now > entry.resetAt) {
    store.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (entry.count >= limit) {
    return false;
  }

  entry.count++;
  return true;
}
