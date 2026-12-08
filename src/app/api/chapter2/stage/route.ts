import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok } from "@/lib/api";
import { ensureActiveCourse, ensurePet } from "@/lib/gamification";
import {
  computeCampaignProgress,
  groupClearedStarsByCourse,
  resolveAgeTier,
} from "@/game/campaign";
import {
  buildChapterTwoBeats,
  buildChapterTwoUnits,
  CHAPTER_TWO_NODE_PREFIX,
  isChapterTwoTopicNode,
} from "@/game/chapterTwo";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const sp = new URL(req.url).searchParams;
  const topicSlug = sp.get("topic")?.trim().toLowerCase() ?? "";
  if (!topicSlug || !isChapterTwoTopicNode(`${CHAPTER_TWO_NODE_PREFIX}${topicSlug}`)) {
    return fail("无效的第二章专题编号", 400);
  }

  const requestedCourseCode = sp.get("courseCode")?.trim();
  const rawSeed = Number(sp.get("seed"));
  const seed = Number.isFinite(rawSeed) && rawSeed > 0 ? Math.floor(rawSeed) : Date.now();

  const [{ activeCourse, courses, unlockedIds }, pet, clearedNodes] = await Promise.all([
    ensureActiveCourse(user.id),
    ensurePet(user.id),
    prisma.userNodeProgress.findMany({
      where: {
        userId: user.id,
        stars: { gt: 0 },
      },
      select: { nodeKey: true, courseCode: true, stars: true },
    }),
  ]);

  let targetCourse = activeCourse ?? courses[0];
  if (requestedCourseCode) {
    const matched = courses.find((c) => c.code === requestedCourseCode);
    if (matched && (user.isVip || unlockedIds.has(matched.id))) {
      targetCourse = matched;
    }
  }
  if (!targetCourse) return fail("暂无可用课程", 404);

  const clearedByCourse = groupClearedStarsByCourse(clearedNodes);
  const clearedStars = clearedByCourse[targetCourse.code] ?? {};
  const ageTier = resolveAgeTier(targetCourse.code, user.ageMode);
  const campaign = computeCampaignProgress(ageTier, clearedStars);
  if (!campaign.allCleared) {
    return fail("请先通关第一章全部关卡以解锁第二章专题", 403);
  }

  // 查询当前课程全量词库（严格不设 250-300 上限）
  const [allWords, progressRows] = await Promise.all([
    prisma.word.findMany({
      where: { courseId: targetCourse.id },
      orderBy: { frequency: "asc" },
      select: {
        id: true,
        text: true,
        meaning: true,
        phonetic: true,
        example: true,
        topic: true,
        frequency: true,
      },
    }),
    prisma.userWordProgress.findMany({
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
    }),
  ]);

  if (allWords.length === 0) return fail("当前课程词库为空", 404);

  const units = buildChapterTwoUnits({
    courseCode: targetCourse.code,
    ageTier,
    words: allWords,
    clearedStars,
    chapter1Cleared: true,
  });
  const unit = units.find((u) => u.topicSlug === topicSlug);
  if (!unit) return fail("当前课程不含该专题", 404);

  const beats = buildChapterTwoBeats({
    topicSlug: unit.topicSlug,
    words: allWords,
    progress: progressRows,
    ageTier,
    courseCode: targetCourse.code,
    petName: pet.name,
    seed,
  });

  if (beats.length === 0) return fail("该专题暂无可用题目", 404);

  return ok({
    nodeKey: unit.nodeKey,
    unit,
    courseCode: targetCourse.code,
    courseTitle: targetCourse.title,
    ageTier,
    beats,
    seed,
  });
}
