export type RateLimitCheckResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSec: number;
};

export type SlidingWindowOptions = {
  maxRequests: number;
  windowMs: number;
  maxKeys?: number;
  now?: () => number;
};

/**
 * 内存滑动窗口限流器（支持注入时钟便于单测，键数量超阈值自动清理过期项）。
 */
export class SlidingWindowRateLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly maxKeys: number;
  private readonly now: () => number;
  private readonly buckets = new Map<string, number[]>();

  constructor(options: SlidingWindowOptions) {
    this.maxRequests = Math.max(1, Math.floor(options.maxRequests));
    this.windowMs = Math.max(1000, Math.floor(options.windowMs));
    this.maxKeys = Math.max(100, Math.floor(options.maxKeys ?? 2000));
    this.now = options.now ?? (() => Date.now());
  }

  private pruneExpired(ts: number) {
    const cutoff = ts - this.windowMs;
    for (const [key, list] of this.buckets) {
      const valid = list.filter((t) => t > cutoff);
      if (valid.length === 0) {
        this.buckets.delete(key);
      } else if (valid.length !== list.length) {
        this.buckets.set(key, valid);
      }
    }
  }

  check(key: string): RateLimitCheckResult {
    const ts = this.now();
    const cutoff = ts - this.windowMs;
    const prev = this.buckets.get(key) ?? [];
    const recent = prev.filter((t) => t > cutoff);

    if (recent.length >= this.maxRequests) {
      const oldest = recent[0] ?? ts;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + this.windowMs - ts) / 1000));
      this.buckets.set(key, recent);
      return {
        allowed: false,
        limit: this.maxRequests,
        remaining: 0,
        retryAfterSec,
      };
    }

    recent.push(ts);
    this.buckets.set(key, recent);
    if (this.buckets.size > this.maxKeys) {
      this.pruneExpired(ts);
    }

    return {
      allowed: true,
      limit: this.maxRequests,
      remaining: Math.max(0, this.maxRequests - recent.length),
      retryAfterSec: 0,
    };
  }

  reset(key?: string) {
    if (key === undefined) {
      this.buckets.clear();
    } else {
      this.buckets.delete(key);
    }
  }
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

export function rateLimitResponse(
  result: RateLimitCheckResult,
  message = "操作过于频繁，请稍后再试",
): Response {
  return Response.json(
    { ok: false, error: message },
    {
      status: 429,
      headers: {
        "Retry-After": String(result.retryAfterSec),
        "X-RateLimit-Limit": String(result.limit),
        "X-RateLimit-Remaining": String(result.remaining),
      },
    },
  );
}

const globalForLimiters = globalThis as unknown as {
  __ycRateLimiters?: Record<string, SlidingWindowRateLimiter>;
};

function getOrCreateLimiter(
  name: string,
  maxRequests: number,
  windowMs: number,
): SlidingWindowRateLimiter {
  if (!globalForLimiters.__ycRateLimiters) {
    globalForLimiters.__ycRateLimiters = {};
  }
  if (!globalForLimiters.__ycRateLimiters[name]) {
    globalForLimiters.__ycRateLimiters[name] = new SlidingWindowRateLimiter({
      maxRequests,
      windowMs,
    });
  }
  return globalForLimiters.__ycRateLimiters[name];
}

export const authLoginLimiter = getOrCreateLimiter("auth_login", 10, 60_000);
export const authRegisterLimiter = getOrCreateLimiter("auth_register", 5, 300_000);
export const authGuestLimiter = getOrCreateLimiter("auth_guest", 10, 300_000);
export const authPasswordLimiter = getOrCreateLimiter("auth_password", 5, 300_000);
export const authAccountDeleteLimiter = getOrCreateLimiter("auth_account_delete", 3, 600_000);
export const vipRedeemLimiter = getOrCreateLimiter("vip_redeem", 8, 300_000);
export const ttsLimiter = getOrCreateLimiter("tts", 60, 60_000);
export const asrLimiter = getOrCreateLimiter("asr", 20, 60_000);
