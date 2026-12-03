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
    stages: course.stages.map((s) => ({
      id: s.id,
      title: s.title,
      sortOrder: s.sortOrder,
      requiredXp: s.requiredXp,
      total: ((s.wordIds as string[]) ?? []).length,
      learned: stageProgress[s.id]?.learned ?? 0,
      locked: user ? user.xp < s.requiredXp : s.requiredXp > 0,
    })),
  });
}
