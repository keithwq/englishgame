import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok, readJson } from "@/lib/api";
import { COURSE_UNLOCK_COST } from "@/game/content/cosmetics";

const schema = z.object({
  courseId: z.string().min(1),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "参数错误");

  const { courseId } = parsed.data;
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) return fail("课程不存在", 404);

  const existing = await prisma.userCourseUnlock.findUnique({
    where: { userId_courseId: { userId: user.id, courseId } },
  });
  if (existing) {
    await prisma.user.update({ where: { id: user.id }, data: { activeCourseId: courseId } });
    return ok({ activeCourseId: courseId, alreadyUnlocked: true, coins: user.coins });
  }

  const isVip = user.membershipTier === "vip";
  let nextCoins = user.coins;
  if (!isVip) {
    const debited = await prisma.user.updateMany({
      where: { id: user.id, coins: { gte: COURSE_UNLOCK_COST } },
      data: { coins: { decrement: COURSE_UNLOCK_COST } },
    });
    if (debited.count === 0) {
      return fail(`金币不足，解锁新教材需要 ${COURSE_UNLOCK_COST} 金币`);
    }
    nextCoins -= COURSE_UNLOCK_COST;
  }

  await prisma.$transaction([
    prisma.userCourseUnlock.create({
      data: { userId: user.id, courseId, source: isVip ? "vip" : "coins" },
    }),
    prisma.user.update({
      where: { id: user.id },
      data: { activeCourseId: courseId },
    }),
  ]);

  return ok({ activeCourseId: courseId, alreadyUnlocked: false, coins: nextCoins });
}
