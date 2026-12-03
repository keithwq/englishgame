import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok } from "@/lib/api";

export async function GET() {
  const user = await getCurrentUser();

  const courses = await prisma.course.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { words: true, stages: true, questions: true } } },
  });

  let learnedMap: Record<string, number> = {};
  let dueMap: Record<string, number> = {};
  if (user) {
    const progress = await prisma.userWordProgress.findMany({
      where: { userId: user.id },
      select: { word: { select: { courseId: true } }, due: true, reps: true },
    });
    for (const p of progress) {
      const cid = p.word.courseId;
      if (p.reps > 0) learnedMap[cid] = (learnedMap[cid] ?? 0) + 1;
      if (p.due.getTime() <= Date.now()) dueMap[cid] = (dueMap[cid] ?? 0) + 1;
    }
  }

  return ok({
    courses: courses.map((c) => ({
      id: c.id,
      language: c.language,
      code: c.code,
      title: c.title,
      description: c.description,
      icon: c.icon,
      sortOrder: c.sortOrder,
      totalWords: c._count.words,
      totalStages: c._count.stages,
      totalGrammar: c._count.questions,
      learnedWords: learnedMap[c.id] ?? 0,
      dueWords: dueMap[c.id] ?? 0,
    })),
  });
}
