import { prisma } from "./db";
import { orderWords, type ProgressLite } from "@/game/scheduler";
import type { WeakWordSeed } from "@/game/phaserData";

const DEFAULT_POOL = [
  "forest",
  "garden",
  "lantern",
  "window",
  "bridge",
  "pillow",
  "gentle",
  "courage",
  "homework",
  "breakfast",
  "practice",
  "library",
];

function buildDistractors(targetWord: string, pool: string[], seedIndex: number): string[] {
  const targetKey = targetWord.toLowerCase();
  const candidates = pool.filter((w) => w.toLowerCase() !== targetKey);
  const picked: string[] = [];

  for (let i = 0; i < candidates.length && picked.length < 3; i++) {
    const cand = candidates[(seedIndex * 5 + i * 3) % candidates.length];
    if (!picked.some((p) => p.toLowerCase() === cand.toLowerCase())) {
      picked.push(cand);
    }
  }
  for (const fb of DEFAULT_POOL) {
    if (picked.length >= 3) break;
    if (fb.toLowerCase() !== targetKey && !picked.some((p) => p.toLowerCase() === fb.toLowerCase())) {
      picked.push(fb);
    }
  }
  return picked.slice(0, 3);
}

/** 读取用户当前需要复现的薄弱词/到期词，用于反向唠叨战与薄弱词复仇试炼 */
export async function getUserWeakWords(
  userId: string,
  courseId: string,
  limit = 6,
): Promise<WeakWordSeed[]> {
  const now = new Date();
  const [rows, poolWords] = await Promise.all([
    prisma.userWordProgress.findMany({
      where: {
        userId,
        OR: [{ everWrong: true }, { due: { lte: now } }],
      },
      include: {
        word: {
          select: {
            id: true,
            courseId: true,
            text: true,
            meaning: true,
            phonetic: true,
            frequency: true,
          },
        },
      },
      take: 80,
    }),
    prisma.word.findMany({
      where: courseId ? { courseId } : {},
      orderBy: { frequency: "asc" },
      take: 40,
      select: { text: true },
    }),
  ]);

  const valid = rows.filter((r) => r.word && r.word.text.trim().length > 0);
  if (valid.length === 0) return [];

  const sameCourse = valid.filter((r) => !courseId || r.word.courseId === courseId);
  const otherCourse = valid.filter((r) => courseId && r.word.courseId !== courseId);

  const sortGroup = (group: typeof valid) => {
    const words = group.map((r) => ({
      id: r.word.id,
      frequency: r.word.frequency,
      text: r.word.text,
      meaning: r.word.meaning,
      phonetic: r.word.phonetic,
    }));
    const progress: ProgressLite[] = group.map((r) => ({
      wordId: r.word.id,
      due: r.due,
      reps: r.reps,
      wrongCount: r.wrongCount,
    }));
    return orderWords(words, progress, now);
  };

  const ordered = [...sortGroup(sameCourse), ...sortGroup(otherCourse)];
  const seen = new Set<string>();
  const poolTexts = poolWords.map((w) => w.text).filter(Boolean);
  const result: WeakWordSeed[] = [];

  for (let i = 0; i < ordered.length && result.length < limit; i++) {
    const w = ordered[i];
    const key = w.text.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    result.push({
      word: w.text.trim(),
      meaning: w.meaning?.trim() || w.text.trim(),
      phonetic: w.phonetic ?? undefined,
      distractors: buildDistractors(w.text, poolTexts.length > 0 ? poolTexts : DEFAULT_POOL, i),
    });
  }

  return result;
}
