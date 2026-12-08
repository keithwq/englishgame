import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok } from "@/lib/api";
import { ensureActiveCourse } from "@/lib/gamification";
import {
  computeCampaignProgress,
  groupClearedStarsByCourse,
  resolveAgeTier,
} from "@/game/campaign";
import { buildChapterTwoUnits } from "@/game/chapterTwo";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const sp = new URL(req.url).searchParams;
  const requestedCourseCode = sp.get("courseCode")?.trim();

  const [{ activeCourse, courses, unlockedIds }, clearedNodes] = await Promise.all([
    ensureActiveCourse(user.id),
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
      topic: true,
      frequency: true,
    },
  });

  const clearedByCourse = groupClearedStarsByCourse(clearedNodes);
  const clearedStars = clearedByCourse[targetCourse.code] ?? {};
  const ageTier = resolveAgeTier(targetCourse.code, user.ageMode);
  const campaign = computeCampaignProgress(ageTier, clearedStars);
  const chapter1Cleared = campaign.allCleared;

  const units = buildChapterTwoUnits({
    courseCode: targetCourse.code,
    ageTier,
    words: allWords,
    clearedStars,
    chapter1Cleared,
  });

  return ok({
    courseCode: targetCourse.code,
    courseTitle: targetCourse.title,
    ageTier,
    totalCourseWords: allWords.length,
    chapter1Cleared,
    chapter1ClearedCount: campaign.clearedCount,
    chapter1TotalCount: campaign.totalCount,
    units,
  });
}
