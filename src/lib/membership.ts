export const GUEST_EMAIL_SUFFIX = "@guest.lexipet.local";

export function isGuestEmail(email: string | null | undefined): boolean {
  return Boolean(email && email.toLowerCase().endsWith(GUEST_EMAIL_SUFFIX));
}

export type MembershipLike = {
  membershipTier?: string | null;
  membershipExpiresAt?: Date | string | null;
};

/**
 * 判断用户当前是否处于有效 VIP 期内：
 * - 若存在 membershipExpiresAt，则以到期时间严格大于 now 为准（到期后自动平滑回退 free）；
 * - 若未设置 membershipExpiresAt，则兼容历史手动开通的 membershipTier === "vip"。
 */
export function isActiveVip(
  user: MembershipLike | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!user) return false;
  if (user.membershipExpiresAt != null) {
    const exp =
      user.membershipExpiresAt instanceof Date
        ? user.membershipExpiresAt
        : new Date(user.membershipExpiresAt);
    if (!Number.isFinite(exp.getTime())) return false;
    return exp.getTime() > now.getTime();
  }
  return user.membershipTier === "vip";
}

export function effectiveMembershipTier(
  user: MembershipLike | null | undefined,
  now: Date = new Date(),
): "vip" | "free" {
  return isActiveVip(user, now) ? "vip" : "free";
}

/**
 * 核销兑换码顺延会员到期时间：
 * - 若当前尚有未到期的 VIP，则在原到期时间基础上顺延 durationDays 天；
 * - 否则从当前时刻 now 起算 durationDays 天。
 */
export function computeExtendedExpiry(
  currentExpiresAt: Date | string | null | undefined,
  durationDays: number,
  now: Date = new Date(),
): Date {
  const safeDays = Math.max(1, Math.min(3650, Math.floor(durationDays)));
  let anchorMs = now.getTime();
  if (currentExpiresAt != null) {
    const parsed =
      currentExpiresAt instanceof Date
        ? currentExpiresAt
        : new Date(currentExpiresAt);
    if (Number.isFinite(parsed.getTime()) && parsed.getTime() > anchorMs) {
      anchorMs = parsed.getTime();
    }
  }
  return new Date(anchorMs + safeDays * 86_400_000);
}

export function normalizeRedeemCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, "");
}

export function formatVipExpiryZh(
  expiresAt: Date | string | null | undefined,
): string {
  if (!expiresAt) return "长期有效";
  const d = expiresAt instanceof Date ? expiresAt : new Date(expiresAt);
  if (!Number.isFinite(d.getTime())) return "长期有效";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
