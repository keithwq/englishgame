import { test } from "node:test";
import assert from "node:assert/strict";
import {
  SlidingWindowRateLimiter,
  getClientIp,
  rateLimitResponse,
} from "./rateLimit";

test("SlidingWindowRateLimiter 在窗口内限流并在窗口滑动后自动放行", () => {
  let nowMs = 1_000_000;
  const limiter = new SlidingWindowRateLimiter({
    maxRequests: 3,
    windowMs: 10_000,
    now: () => nowMs,
  });

  const r1 = limiter.check("ip:1.2.3.4");
  assert.equal(r1.allowed, true);
  assert.equal(r1.remaining, 2);

  nowMs += 1_000;
  const r2 = limiter.check("ip:1.2.3.4");
  assert.equal(r2.allowed, true);
  assert.equal(r2.remaining, 1);

  nowMs += 1_000;
  const r3 = limiter.check("ip:1.2.3.4");
  assert.equal(r3.allowed, true);
  assert.equal(r3.remaining, 0);

  // 第 4 次触发限流
  nowMs += 1_000;
  const r4 = limiter.check("ip:1.2.3.4");
  assert.equal(r4.allowed, false);
  assert.equal(r4.remaining, 0);
  assert.ok(r4.retryAfterSec >= 1 && r4.retryAfterSec <= 10);

  // 另一个 key 互不干扰
  assert.equal(limiter.check("ip:9.9.9.9").allowed, true);

  // 时间推进越过第一次请求窗口后放行
  nowMs = 1_010_001;
  const r5 = limiter.check("ip:1.2.3.4");
  assert.equal(r5.allowed, true);
});

test("getClientIp 与 rateLimitResponse 正确解析代理头与返回 429 Retry-After", async () => {
  const req1 = new Request("https://example.com/api/auth/login", {
    headers: { "x-forwarded-for": "203.0.113.10, 10.0.0.1" },
  });
  assert.equal(getClientIp(req1), "203.0.113.10");

  const req2 = new Request("https://example.com/api/auth/login", {
    headers: { "x-real-ip": "198.51.100.5" },
  });
  assert.equal(getClientIp(req2), "198.51.100.5");

  const req3 = new Request("https://example.com/api/auth/login");
  assert.equal(getClientIp(req3), "unknown");

  const res = rateLimitResponse(
    { allowed: false, limit: 10, remaining: 0, retryAfterSec: 42 },
    "请稍候重试",
  );
  assert.equal(res.status, 429);
  assert.equal(res.headers.get("Retry-After"), "42");
  assert.equal(res.headers.get("X-RateLimit-Limit"), "10");
  assert.equal(res.headers.get("X-RateLimit-Remaining"), "0");
  const body = (await res.json()) as { ok: boolean; error: string };
  assert.equal(body.ok, false);
  assert.equal(body.error, "请稍候重试");
});
