import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok } from "@/lib/api";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const [progress, sessions, badges, pet, customBooks] = await Promise.all([
    prisma.userWordProgress.findMany({
      where: { userId: user.id },
      select: { wordId: true, reps: true, lapses: true, wrongCount: true, isFavorite: true, everWrong: true, due: true, state: true },
    }),
    prisma.studySession.findMany({ where: { userId: user.id }, take: 500, orderBy: { startedAt: "desc" } }),
    prisma.badge.findMany({ where: { userId: user.id }, select: { code: true, unlockedAt: true } }),
    prisma.pet.findUnique({ where: { userId: user.id } }),
    prisma.customWordBook.findMany({ where: { userId: user.id } }),
  ]);

  return ok({
    exportedAt: new Date().toISOString(),
    version: 1,
    user: { name: user.name, avatar: user.avatar, xp: user.xp, coins: user.coins, level: user.level, streak: user.streak },
    progress,
    sessions,
    badges,
    pet,
    customBooks,
  });
}
