import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { xpProgress, ensurePet } from "@/lib/gamification";
import { dateStr, lastNDaysLabels } from "@/lib/date";
import { ok } from "@/lib/api";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return ok({ user: null });

  const todayStart = new Date(dateStr() + "T00:00:00");
  const labels = lastNDaysLabels(7);

  const [dueCount, learnedCount, todayReviews, pet, badges, logs] = await Promise.all([
    prisma.userWordProgress.count({ where: { userId: user.id, due: { lte: new Date() } } }),
    prisma.userWordProgress.count({ where: { userId: user.id, reps: { gt: 0 } } }),
    prisma.reviewLog.count({ where: { userId: user.id, reviewedAt: { gte: todayStart } } }),
    ensurePet(user.id),
    prisma.badge.findMany({ where: { userId: user.id }, select: { code: true } }),
    prisma.reviewLog.findMany({
      where: { userId: user.id, reviewedAt: { gte: new Date(labels[0] + "T00:00:00") } },
      select: { reviewedAt: true },
    }),
  ]);

  // 最近 7 天每日复习量
  const activity = labels.map((label) => ({
    day: label,
    count: logs.filter((l) => dateStr(l.reviewedAt) === label).length,
  }));

  return ok({
    user: {
      id: user.id,
      name: user.name,
      avatar: user.avatar,
      xp: user.xp,
      coins: user.coins,
      level: user.level,
      streak: user.streak,
      totalReviews: user.totalReviews,
      correctReviews: user.correctReviews,
    },
    xp: xpProgress(user.xp),
    dueCount,
    learnedCount,
    todayReviews,
    pet: { species: pet.species, name: pet.name, level: pet.level, exp: pet.exp, mood: pet.mood },
    badges: badges.map((b) => b.code),
    activity,
  });
}
