import { z } from "zod";
import { prisma } from "@/lib/db";
import { clearSession, getCurrentUser, verifyPassword } from "@/lib/auth";
import { fail, ok, readJson } from "@/lib/api";
import { isGuestEmail } from "@/lib/membership";
import { authAccountDeleteLimiter, rateLimitResponse } from "@/lib/rateLimit";

const schema = z.object({
  password: z.string().optional(),
  confirmText: z.string().optional(),
});

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const rl = authAccountDeleteLimiter.check(`user:${user.id}`);
  if (!rl.allowed) {
    return rateLimitResponse(rl, "注销请求过于频繁，请稍后再试");
  }

  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return fail("参数格式错误");
  }

  const isGuest = isGuestEmail(user.email);
  if (isGuest) {
    if (parsed.data.confirmText?.trim() !== "确认注销") {
      return fail("请输入「确认注销」以确认删除当前试玩账号", 400);
    }
  } else {
    const password = parsed.data.password ?? "";
    if (!password) {
      return fail("请输入登录密码以确认注销", 400);
    }
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { passwordHash: true },
    });
    if (!dbUser || !(await verifyPassword(password, dbUser.passwordHash))) {
      return fail("登录密码不正确，无法注销账号", 400);
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.vipRedeemLog.deleteMany({ where: { userId: user.id } });
    await tx.userWordProgress.deleteMany({ where: { userId: user.id } });
    await tx.reviewLog.deleteMany({ where: { userId: user.id } });
    await tx.studySession.deleteMany({ where: { userId: user.id } });
    await tx.stageProgress.deleteMany({ where: { userId: user.id } });
    await tx.userNodeProgress.deleteMany({ where: { userId: user.id } });
    await tx.userBossCard.deleteMany({ where: { userId: user.id } });
    await tx.userCosmetic.deleteMany({ where: { userId: user.id } });
    await tx.userCourseUnlock.deleteMany({ where: { userId: user.id } });
    await tx.badge.deleteMany({ where: { userId: user.id } });
    await tx.checkIn.deleteMany({ where: { userId: user.id } });
    await tx.customWordBook.deleteMany({ where: { userId: user.id } });
    await tx.pet.deleteMany({ where: { userId: user.id } });
    await tx.user.delete({ where: { id: user.id } });
  });

  await clearSession();
  return ok({ deleted: true });
}
