import { test } from "node:test";
import assert from "node:assert/strict";
import {
  computeExtendedExpiry,
  effectiveMembershipTier,
  formatVipExpiryZh,
  isActiveVip,
  isGuestEmail,
  normalizeRedeemCode,
} from "./membership";

test("isActiveVip 与 effectiveMembershipTier 在到期后自动平滑回退 free", () => {
  const now = new Date("2026-12-08T12:00:00Z");

  assert.equal(isActiveVip(null, now), false);
  assert.equal(isActiveVip({ membershipTier: "free", membershipExpiresAt: null }, now), false);
  // 兼容历史无到期时间手动 VIP
  assert.equal(isActiveVip({ membershipTier: "vip", membershipExpiresAt: null }, now), true);

  // 未到期 VIP
  assert.equal(
    isActiveVip(
      { membershipTier: "vip", membershipExpiresAt: new Date("2027-01-08T00:00:00Z") },
      now,
    ),
    true,
  );
  assert.equal(
    effectiveMembershipTier(
      { membershipTier: "vip", membershipExpiresAt: new Date("2027-01-08T00:00:00Z") },
      now,
    ),
    "vip",
  );

  // 已到期 VIP 自动回退 free
  assert.equal(
    isActiveVip(
      { membershipTier: "vip", membershipExpiresAt: new Date("2026-12-08T11:59:59Z") },
      now,
    ),
    false,
  );
  assert.equal(
    effectiveMembershipTier(
      { membershipTier: "vip", membershipExpiresAt: new Date("2026-12-08T11:59:59Z") },
      now,
    ),
    "free",
  );
});

test("computeExtendedExpiry 支持从当前时间激活或从剩余 VIP 期限顺延", () => {
  const now = new Date("2026-12-08T00:00:00Z");

  const fresh = computeExtendedExpiry(null, 30, now);
  assert.equal(fresh.toISOString(), "2027-01-07T00:00:00.000Z");

  const expired = computeExtendedExpiry(new Date("2026-11-01T00:00:00Z"), 30, now);
  assert.equal(expired.toISOString(), "2027-01-07T00:00:00.000Z");

  const active = computeExtendedExpiry(new Date("2026-12-20T00:00:00Z"), 30, now);
  assert.equal(active.toISOString(), "2027-01-19T00:00:00.000Z");
});

test("normalizeRedeemCode, isGuestEmail 与 formatVipExpiryZh 格式正确", () => {
  assert.equal(normalizeRedeemCode(" ycvip - 2026 ab "), "YCVIP-2026AB");
  assert.equal(isGuestEmail("guest_abc@guest.lexipet.local"), true);
  assert.equal(isGuestEmail("parent@example.com"), false);
  assert.equal(formatVipExpiryZh(null), "长期有效");
  assert.equal(formatVipExpiryZh(new Date("2027-01-19T12:00:00Z")), "2027-01-19");
});
