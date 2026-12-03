import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok } from "@/lib/api";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();

  const course = await prisma.course.findUnique({
    where: { id },
    include: {
      stages: { orderBy: { sortOrder: "asc" } },
      _count: { select: { words: true, questions: true } },
    },
  });
  if (!course) return fail("课程不存在", 404);

  let stageProgress: Record<string, { learned: number; total: number }> = {};
  let starsByStage: Record<string, number> = {};
  if (user) {
    const stageWordIds = new Map<string, string[]>();
    for (const s of course.stages) stageWordIds.set(s.id, (s.wordIds as string[]) ?? []);
    const allIds = course.stages.flatMap((s) => (s.wordIds as string[]) ?? []);
    const prog = await prisma.userWordProgress.findMany({
      where: { userId: user.id, wordId: { in: allIds } },
      select: { wordId: true, reps: true },
    });
    const learnedSet = new Set(prog.filter((p) => p.reps > 0).map((p) => p.wordId));
    for (const [sid, ids] of stageWordIds) {
      stageProgress[sid] = { learned: ids.filter((w) => learnedSet.has(w)).length, total: ids.length };
    }
    const sp = await prisma.stageProgress.findMany({
      where: { userId: user.id, stageId: { in: course.stages.map((s) => s.id) } },
      select: { stageId: true, bestStars: true },
    });
    starsByStage = Object.fromEntries(sp.map((p) => [p.stageId, p.bestStars]));
  }

  return ok({
    course: {
      id: course.id,
      language: course.language,
      code: course.code,
      title: course.title,
      description: course.description,
      icon: course.icon,
      totalWords: course._count.words,
      totalGrammar: course._count.questions,
    },
    stages: course.stages.map((s, i) => {
      const prevStars = i > 0 ? starsByStage[course.stages[i - 1].id] ?? 0 : 1;
      return {
        id: s.id,
        title: s.title,
        sortOrder: s.sortOrder,
        kind: s.kind,
        requiredXp: s.requiredXp,
        total: ((s.wordIds as string[]) ?? []).length,
        learned: stageProgress[s.id]?.learned ?? 0,
        stars: starsByStage[s.id] ?? 0,
        locked: i === 0 ? false : prevStars === 0,
      };
    }),
  });
}
