import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { createNewCard, reviewCard, reviveCard, cardToScalar, ratingFromCorrect, retrievability } from "@/lib/fsrs";
import { fail, ok, readJson } from "@/lib/api";

const schema = z.object({
  sessionId: z.string(),
  wordId: z.string(),
  correct: z.boolean(),
  elapsedMs: z.number().optional(),
  shielded: z.boolean().optional(),
  challenge: z.boolean().optional(),
});

export async function POST(req: Request) {
  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail("参数错误");
  const { sessionId, wordId, correct, elapsedMs, shielded, challenge } = parsed.data;

  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const session = await prisma.studySession.findUnique({ where: { id: sessionId } });
  if (!session || session.userId !== user.id) return fail("会话不存在", 404);

  const now = new Date();
  const existing = await prisma.userWordProgress.findUnique({
    where: { userId_wordId: { userId: user.id, wordId } },
  });
  const card = existing ? reviveCard(existing.card) : createNewCard(now);
  const rating = ratingFromCorrect(correct, elapsedMs);
  const { card: newCard, log } = reviewCard(card, rating, now);
  const scalar = cardToScalar(newCard);

  await prisma.$transaction([
    prisma.userWordProgress.upsert({
      where: { userId_wordId: { userId: user.id, wordId } },
      update: {
        due: scalar.due,
        stability: scalar.stability,
        difficulty: scalar.difficulty,
        scheduledDays: scalar.scheduledDays,
        reps: scalar.reps,
        lapses: scalar.lapses,
        state: scalar.state,
        lastReview: scalar.lastReview,
        card: newCard as unknown as object,
        wrongCount: { increment: correct ? 0 : 1 },
        everWrong: correct ? undefined : true,
      },
      create: {
        userId: user.id,
        wordId,
        due: scalar.due,
        stability: scalar.stability,
        difficulty: scalar.difficulty,
        scheduledDays: scalar.scheduledDays,
        reps: scalar.reps,
        lapses: scalar.lapses,
        state: scalar.state,
        lastReview: scalar.lastReview,
        card: newCard as unknown as object,
        wrongCount: correct ? 0 : 1,
        everWrong: !correct,
      },
    }),
    prisma.reviewLog.create({
      data: {
        userId: user.id,
        wordId,
        rating,
        scheduledDays: newCard.scheduled_days,
        elapsedDays: (log as { elapsed_days?: number }).elapsed_days ?? 0,
      },
    }),
    prisma.studySession.update({
      where: { id: sessionId },
      // 挑战词命中不计入敌方扣血（session.correct 即敌人受伤来源）；护盾挡下的错误不扣心
      data: {
        total: { increment: 1 },
        correct: { increment: correct && !challenge ? 1 : 0 },
        heartsLost: { increment: !correct && !shielded ? 1 : 0 },
      },
    }),
    prisma.user.update({
      where: { id: user.id },
      data: { totalReviews: { increment: 1 }, correctReviews: { increment: correct ? 1 : 0 } },
    }),
  ]);

  return ok({
    correct,
    rating,
    retrievability: retrievability(newCard, now),
    due: newCard.due,
    reps: newCard.reps,
    lapses: newCard.lapses,
  });
}
