import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok, readJson } from "@/lib/api";
import {
  computeExtendedExpiry,
  isGuestEmail,
  normalizeRedeemCode,
} from "@/lib/membership";
import { rateLimitResponse, vipRedeemLimiter } from "@/lib/rateLimit";

const schema = z.object({
  code: z.string().trim().min(4, "请输入有效的 VIP 兑换码").max(40, "兑换码长度过长"),
});

class RedeemError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录再兑换 VIP 权益", 401);

  const rl = vipRedeemLimiter.check(`user:${user.id}`);
  if (!rl.allowed) {
    return rateLimitResponse(rl, "兑换尝试过于频繁，请稍后再试");
  }

  if (isGuestEmail(user.email)) {
    return Response.json(
      {
        ok: false,
        code: "GUEST_BIND_REQUIRED",
        error:
          "游客账号请先一键绑定正式邮箱，再领取 VIP 权益（所有试玩进度与语灵将完整保留）",
      },
      { status: 403 },
    );
  }

  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "兑换码格式不正确");
  }

  const normalizedCode = normalizeRedeemCode(parsed.data.code);
  if (normalizedCode.length < 4) {
    return fail("请输入有效的 VIP 兑换码");
  }

  try {
    const now = new Date();
    const result = await prisma.$transaction(async (tx) => {
      const codeRow = await tx.vipRedeemCode.findUnique({
        where: { code: normalizedCode },
      });
      if (!codeRow) {
        throw new RedeemError("兑换码不存在，请核对后重试", 404);
      }
      if (codeRow.disabled) {
        throw new RedeemError("该兑换码已停用", 410);
      }
      if (codeRow.expiresAt && codeRow.expiresAt.getTime() <= now.getTime()) {
        throw new RedeemError("该兑换码已过兑换有效期", 410);
      }

      const duplicateBatch = await tx.vipRedeemLog.findUnique({
        where: {
          userId_batchLabel: {
            userId: user.id,
            batchLabel: codeRow.batchLabel,
          },
        },
      });
      if (duplicateBatch) {
        throw new RedeemError(
          `你已领取过「${codeRow.batchLabel}」批次的 VIP 体验权益，不可重复领取`,
          409,
        );
      }

      const claimed = await tx.vipRedeemCode.updateMany({
        where: {
          id: codeRow.id,
          disabled: false,
          usedCount: { lt: codeRow.maxUses },
        },
        data: {
          usedCount: { increment: 1 },
        },
      });
      if (claimed.count === 0) {
        throw new RedeemError("该兑换码已被领完", 409);
      }

      const freshUser = await tx.user.findUnique({
        where: { id: user.id },
        select: { membershipExpiresAt: true },
      });
      const previousExpires = freshUser?.membershipExpiresAt ?? null;
      const newExpiresAt = computeExtendedExpiry(
        previousExpires,
        codeRow.durationDays,
        now,
      );

      await tx.user.update({
        where: { id: user.id },
        data: {
          membershipTier: "vip",
          membershipExpiresAt: newExpiresAt,
        },
      });

      await tx.vipRedeemLog.create({
        data: {
          codeId: codeRow.id,
          userId: user.id,
          batchLabel: codeRow.batchLabel,
          durationDays: codeRow.durationDays,
          previousExpires,
          newExpiresAt,
        },
      });

      return {
        membershipTier: "vip" as const,
        membershipExpiresAt: newExpiresAt.toISOString(),
        durationDays: codeRow.durationDays,
        batchLabel: codeRow.batchLabel,
      };
    });

    return ok(result);
  } catch (err) {
    if (err instanceof RedeemError) {
      return fail(err.message, err.status);
    }
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return fail("该批次 VIP 权益已领取过，请勿重复提交", 409);
    }
    throw err;
  }
}
