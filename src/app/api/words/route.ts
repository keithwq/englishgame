import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok } from "@/lib/api";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const sp = new URL(req.url).searchParams;
  const filter = sp.get("filter") ?? "all";
  const courseId = sp.get("courseId") ?? undefined;

  const words = await prisma.word.findMany({
    where: courseId ? { courseId } : {},
    orderBy: { frequency: "asc" },
    take: 300,
    select: { id: true, text: true, meaning: true, phonetic: true, example: true, courseId: true },
  });

  const prog = await prisma.userWordProgress.findMany({
    where: { userId: user.id, wordId: { in: words.map((w) => w.id) } },
    select: { wordId: true, reps: true, due: true, isFavorite: true, wrongCount: true, everWrong: true, state: true },
  });
  const map = new Map(prog.map((p) => [p.wordId, p]));

  let list = words.map((w) => {
    const p = map.get(w.id);
    return {
      ...w,
      progress: p
        ? { reps: p.reps, due: p.due, isFavorite: p.isFavorite, wrongCount: p.wrongCount, everWrong: p.everWrong, state: p.state }
        : null,
    };
  });

  if (filter === "wrong") list = list.filter((r) => r.progress?.everWrong);
  if (filter === "favorite") list = list.filter((r) => r.progress?.isFavorite);

  return ok({ words: list });
}
