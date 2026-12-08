import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok } from "@/lib/api";
import { ensureActiveCourse, ensurePet } from "@/lib/gamification";
import { resolveAgeTier } from "@/game/campaign";
import {
  buildDailyTrialBeats,
  DAILY_TRIAL_NODE_KEY,
  selectTrialWordSeeds,
  type TrialFocusMode,
} from "@/game/dailyTrial";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const sp = new URL(req.url).searchParams;
  const requestedCourseCode = sp.get("courseCode")?.trim();
  const rawMode = sp.get("mode")?.trim();
  const focusMode: TrialFocusMode =
    rawMode === "paraphrase" || rawMode === "dictation" ? rawMode : "mixed";
  const rawSeed = Number(sp.get("seed"));
  const seed = Number.isFinite(rawSeed) && rawSeed > 0 ? Math.floor(rawSeed) : Date.now();
  const rawLimit = sp.get("limit");
  const limitParam = rawLimit && rawLimit.trim().length > 0 ? Number(rawLimit) : Number.NaN;
  const limit = Number.isFinite(limitParam) ? Math.max(4, Math.min(10, Math.floor(limitParam))) : 6;

  const [{ activeCourse, courses, unlockedIds }, pet] = await Promise.all([
    ensureActiveCourse(user.id),
    ensurePet(user.id),
  ]);

  let targetCourse = activeCourse ?? courses[0];
  if (requestedCourseCode) {
    const matched = courses.find((c) => c.code === requestedCourseCode);
    if (matched && (user.isVip || unlockedIds.has(matched.id))) {
      targetCourse = matched;
    }
  }
  if (!targetCourse) return fail("暂无可用课程", 404);

  // 查询当前课程全量词库（严格不设 250-300 上限）
  const allWords = await prisma.word.findMany({
    where: { courseId: targetCourse.id },
    orderBy: { frequency: "asc" },
    select: {
      id: true,
      text: true,
      meaning: true,
      phonetic: true,
      example: true,
      frequency: true,
    },
  });

  if (allWords.length === 0) return fail("当前课程词库为空", 404);

  const progressRows = await prisma.userWordProgress.findMany({
    where: {
      userId: user.id,
      word: { courseId: targetCourse.id },
    },
    select: {
      wordId: true,
      due: true,
      reps: true,
      wrongCount: true,
      everWrong: true,
    },
  });

  const now = new Date();
  const seeds = selectTrialWordSeeds(allWords, progressRows, { now, limit, seed });
  const ageTier = resolveAgeTier(targetCourse.code, user.ageMode);
  const distractorPool = allWords
    .map((w) => w.text.trim())
    .filter((t) => Boolean(t) && !t.includes(" "));

  const beats = buildDailyTrialBeats({
    courseCode: targetCourse.code,
    ageTier,
    petName: pet.name,
    seeds,
    distractorPool: distractorPool.length > 0 ? distractorPool : allWords.map((w) => w.text),
    seed,
    focusMode,
  });

  const dueCount = progressRows.filter((p) => p.due <= now || p.everWrong).length;

  return ok({
    nodeKey: DAILY_TRIAL_NODE_KEY,
    courseCode: targetCourse.code,
    courseTitle: targetCourse.title,
    ageTier,
    courseTotalWords: allWords.length,
    reviewedCount: progressRows.filter((p) => p.reps > 0).length,
    dueCount,
    beats,
    seed,
  });
}
