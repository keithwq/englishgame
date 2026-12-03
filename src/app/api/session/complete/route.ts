import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { awardXp, awardCoins, updateStreak, evaluateBadges } from "@/lib/gamification";
import { fail, ok, readJson } from "@/lib/api";

const schema = z.object({ sessionId: z.string() });

export async function POST(req: Request) {
  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail("参数错误");

  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const session = await prisma.studySession.findUnique({ where: { id: parsed.data.sessionId } });
  if (!session || session.userId !== user.id) return fail("会话不存在", 404);
  if (session.endedAt) {
    return ok({ alreadyCompleted: true, correct: session.correct, total: session.total, xpEarned: session.xpEarned, coinsEarned: session.coinsEarned });
  }

  const correct = session.correct;
  const total = session.total || 1;
  const accuracy = Math.round((correct / total) * 100);
  const xpEarned = correct * 10 + (accuracy === 100 && total >= 5 ? 5 : 0);
  const coinsEarned = correct * 2 + (accuracy === 100 && total >= 5 ? 5 : 0);

  const [xpRes] = await Promise.all([
    awardXp(user.id, xpEarned),
    awardCoins(user.id, coinsEarned),
  ]);
  const newStreak = await updateStreak(user.id);
  const newBadges = await evaluateBadges(user.id);

  await prisma.studySession.update({
    where: { id: session.id },
    data: { endedAt: new Date(), xpEarned, coinsEarned },
  });

  return ok({
    correct,
    total,
    accuracy,
    xpEarned,
    coinsEarned,
    leveledUp: xpRes.leveledUp,
    newLevel: xpRes.newLevel,
    newStreak,
    newBadges: newBadges.map((b) => ({ code: b.code, name: b.name, icon: b.icon })),
  });
}
