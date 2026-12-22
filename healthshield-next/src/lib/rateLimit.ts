/**
 * Zero-dependency sliding-window IP rate limiter for Next.js API routes.
 * Note: On serverless platforms (e.g. Vercel), limits are enforced per warm instance;
 * swap with Upstash Redis for strict global cross-region quotas at high traffic.
 */

interface Bucket {
  timestamps: number[];
}

const buckets = new Map<string, Bucket>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  limit: number;
  retryAfterSec: number;
}

export function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim() || "unknown";
  return req.headers.get("x-real-ip")?.trim() || "local";
}

export function checkRateLimit(
  req: Request,
  scope: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const key = `${scope}:${getClientIp(req)}`;
  const cutoff = now - windowMs;

  // Periodic lightweight cleanup to prevent unbounded growth
  if (buckets.size > 2000) {
    for (const [k, b] of buckets.entries()) {
      const kept = b.timestamps.filter((t) => t > cutoff);
      if (!kept.length) buckets.delete(k);
      else b.timestamps = kept;
    }
  }

  const bucket = buckets.get(key) || { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

  if (bucket.timestamps.length >= limit) {
    const oldest = bucket.timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(key, bucket);
    return { allowed: false, remaining: 0, limit, retryAfterSec };
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);
  return {
    allowed: true,
    remaining: Math.max(0, limit - bucket.timestamps.length),
    limit,
    retryAfterSec: 0
  };
}

export function rateLimitResponse(rl: RateLimitResult, label: string): Response {
  return Response.json(
    {
      error: `Too many ${label} requests. Please wait ${rl.retryAfterSec}s and try again.`
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(rl.retryAfterSec),
        "X-RateLimit-Limit": String(rl.limit),
        "X-RateLimit-Remaining": "0"
      }
    }
  );
}
