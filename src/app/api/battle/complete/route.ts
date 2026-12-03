import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { awardXp, awardCoins, updateStreak, evaluateBadges, gainPetExp } from "@/lib/gamification";
import { battleRewards, starsFor } from "@/lib/battle";
import { fail, ok, readJson } from "@/lib/api";

const schema = z.object({
  sessionId: z.string(),
  stageId: z.string().optional(),
  heartsLeft: z.number().int().min(0).max(10),
  heartsMax: z.number().int().min(1).max(10),
  mistakes: z.number().int().min(0).default(0),
  comboMax: z.number().int().min(0).default(0),
  bossHp: z.number().int().min(1).max(100).optional(),
});

export async function POST(req: Request) {
  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "参数错误");
  const { sessionId, stageId, heartsLeft, heartsMax, bossHp } = parsed.data;

  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const session = await prisma.studySession.findUnique({ where: { id: sessionId } });
  if (!session || session.userId !== user.id) return fail("会话不存在", 404);
  if (session.endedAt) {
    return ok({
      alreadyCompleted: true,
      cleared: session.correct > 0,
      stars: 0,
      xpEarned: session.xpEarned,
      coinsEarned: session.coinsEarned,
    });
  }

  const correct = session.correct;
  const cleared = heartsLeft > 0 && (bossHp ? correct >= bossHp : true);
  const stars = starsFor(heartsLeft, heartsMax, cleared);
  const rewards = battleRewards(correct, stars, cleared);

  const [xpRes] = await Promise.all([
    awardXp(user.id, rewards.xp),
    awardCoins(user.id, rewards.coins),
  ]);
  const newStreak = await updateStreak(user.id);
  const newBadges = await evaluateBadges(user.id);
  const pet = await gainPetExp(user.id, rewards.petExp, cleared ? 5 : -3);

  await prisma.studySession.update({
    where: { id: session.id },
    data: { endedAt: new Date(), xpEarned: rewards.xp, coinsEarned: rewards.coins },
  });

  // 记录关卡战绩（只有关卡战斗才写）
  let nextStage: { id: string; title: string } | null = null;
  if (stageId) {
    const stage = await prisma.stage.findUnique({ where: { id: stageId } });
    if (stage) {
      const existing = await prisma.stageProgress.findUnique({
        where: { userId_stageId: { userId: user.id, stageId } },
      });
      const bestStars = Math.max(existing?.bestStars ?? 0, stars);
      await prisma.stageProgress.upsert({
        where: { userId_stageId: { userId: user.id, stageId } },
        update: {
          attempts: { increment: 1 },
          stars,
          bestStars,
          clearedAt: bestStars > 0 ? existing?.clearedAt ?? new Date() : null,
        },
        create: {
          userId: user.id,
          stageId,
          stars,
          bestStars,
          attempts: 1,
          clearedAt: bestStars > 0 ? new Date() : null,
        },
      });

      const next = await prisma.stage.findFirst({
        where: { courseId: stage.courseId, sortOrder: { gt: stage.sortOrder } },
        orderBy: { sortOrder: "asc" },
        select: { id: true, title: true },
      });
      nextStage = next;
    }
  }

  return ok({
    cleared,
    stars,
    heartsLeft,
    heartsMax,
    correct,
    total: session.total,
    accuracy: Math.round((correct / Math.max(1, session.total)) * 100),
    xpEarned: rewards.xp,
    coinsEarned: rewards.coins,
    leveledUp: xpRes.leveledUp,
    newLevel: xpRes.newLevel,
    newStreak,
    newBadges: newBadges.map((b) => ({ code: b.code, name: b.name, icon: b.icon })),
    pet: {
      level: pet.level,
      exp: pet.exp,
      expNeed: pet.expNeed,
      mood: pet.mood,
      leveledUp: pet.leveledUp,
      xpGain: rewards.petExp,
    },
    nextStage,
  });
}
