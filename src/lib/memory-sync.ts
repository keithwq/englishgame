import { prisma } from "./db";
import {
  cardToScalar,
  createNewCard,
  ratingFromCorrect,
  reviewCard,
  reviveCard,
} from "./fsrs";

export type WordAttemptInput = {
  word: string;
  meaning?: string;
  phonetic?: string;
  correct: boolean;
  elapsedMs?: number;
};

export type AggregatedWordAttempt = {
  word: string;
  meaning: string;
  phonetic?: string;
  correct: boolean;
  elapsedMs?: number;
};

export function resolveNextEverWrong(prevEverWrong: boolean, correct: boolean): boolean {
  return correct ? false : Boolean(prevEverWrong || true);
}

/** 将单局同一单词的多次作答折叠为一条 FSRS 复习记录（有任意一次失误即判为错词） */
export function aggregateWordAttempts(
  attempts: WordAttemptInput[],
): AggregatedWordAttempt[] {
  const byKey = new Map<string, AggregatedWordAttempt>();

  for (const item of attempts) {
    const cleanWord = item.word.trim();
    const key = cleanWord.toLowerCase();
    if (!cleanWord) continue;

    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, {
        word: cleanWord,
        meaning: item.meaning?.trim() || cleanWord,
        phonetic: item.phonetic?.trim() || undefined,
        correct: item.correct,
        elapsedMs: item.elapsedMs,
      });
      continue;
    }

    if (item.meaning?.trim() && existing.meaning === existing.word) {
      existing.meaning = item.meaning.trim();
    }
    if (item.phonetic?.trim() && !existing.phonetic) {
      existing.phonetic = item.phonetic.trim();
    }

    if (!item.correct) {
      existing.correct = false;
    }

    if (typeof item.elapsedMs === "number") {
      if (typeof existing.elapsedMs !== "number") {
        existing.elapsedMs = item.elapsedMs;
      } else if (existing.correct) {
        existing.elapsedMs = Math.min(existing.elapsedMs, item.elapsedMs);
      }
    }
  }

  return Array.from(byKey.values());
}

/** 将冒险关卡/BOSS战中的作答结果写入 FSRS 调度表与错词本 */
export async function recordAdventureWordResults(
  userId: string,
  courseCode: string,
  attempts: WordAttemptInput[],
): Promise<number> {
  const aggregated = aggregateWordAttempts(attempts);
  if (aggregated.length === 0) return 0;

  let course = await prisma.course.findFirst({
    where: { code: courseCode },
    select: { id: true, language: true },
  });
  if (!course) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { activeCourseId: true },
    });
    if (user?.activeCourseId) {
      course = await prisma.course.findUnique({
        where: { id: user.activeCourseId },
        select: { id: true, language: true },
      });
    }
  }
  if (!course) {
    course = await prisma.course.findFirst({
      orderBy: { sortOrder: "asc" },
      select: { id: true, language: true },
    });
  }
  if (!course) return 0;

  const existingWords = await prisma.word.findMany({
    where: { courseId: course.id },
    select: { id: true, text: true, meaning: true, phonetic: true },
  });
  const wordMap = new Map(existingWords.map((w) => [w.text.toLowerCase(), w]));

  for (const item of aggregated) {
    const key = item.word.toLowerCase();
    if (!wordMap.has(key)) {
      const created = await prisma.word.create({
        data: {
          courseId: course.id,
          lang: course.language,
          text: item.word,
          meaning: item.meaning || item.word,
          phonetic: item.phonetic ?? null,
          frequency: 5000,
        },
        select: { id: true, text: true, meaning: true, phonetic: true },
      });
      wordMap.set(key, created);
    }
  }

  const targetIds = aggregated
    .map((a) => wordMap.get(a.word.toLowerCase())?.id)
    .filter((id): id is string => Boolean(id));

  if (targetIds.length === 0) return 0;

  const existingProgress = await prisma.userWordProgress.findMany({
    where: { userId, wordId: { in: targetIds } },
  });
  const progByWordId = new Map(existingProgress.map((p) => [p.wordId, p]));

  const now = new Date();
  let correctCount = 0;

  const txOps = aggregated.flatMap((item) => {
    const wordRow = wordMap.get(item.word.toLowerCase());
    if (!wordRow) return [];

    if (item.correct) correctCount += 1;
    const prev = progByWordId.get(wordRow.id);
    const card = prev ? reviveCard(prev.card) : createNewCard(now);
    const rating = ratingFromCorrect(item.correct, item.elapsedMs);
    const { card: newCard, log } = reviewCard(card, rating, now);
    const scalar = cardToScalar(newCard);

    return [
      prisma.userWordProgress.upsert({
        where: { userId_wordId: { userId, wordId: wordRow.id } },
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
          wrongCount: { increment: item.correct ? 0 : 1 },
          everWrong: resolveNextEverWrong(Boolean(prev?.everWrong), item.correct),
        },
        create: {
          userId,
          wordId: wordRow.id,
          due: scalar.due,
          stability: scalar.stability,
          difficulty: scalar.difficulty,
          scheduledDays: scalar.scheduledDays,
          reps: scalar.reps,
          lapses: scalar.lapses,
          state: scalar.state,
          lastReview: scalar.lastReview,
          card: newCard as unknown as object,
          wrongCount: item.correct ? 0 : 1,
          everWrong: !item.correct,
        },
      }),
      prisma.reviewLog.create({
        data: {
          userId,
          wordId: wordRow.id,
          rating,
          scheduledDays: newCard.scheduled_days,
          elapsedDays: (log as { elapsed_days?: number }).elapsed_days ?? 0,
        },
      }),
    ];
  });

  if (txOps.length === 0) return 0;

  await prisma.$transaction([
    ...txOps,
    prisma.user.update({
      where: { id: userId },
      data: {
        totalReviews: { increment: aggregated.length },
        correctReviews: { increment: correctCount },
      },
    }),
  ]);
  return aggregated.length;
}
