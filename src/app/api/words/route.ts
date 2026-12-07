import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok } from "@/lib/api";
import { dedupeWordsByText } from "@/lib/wordDedupe";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const sp = new URL(req.url).searchParams;
  const filter = sp.get("filter") ?? "all";
  const courseId = sp.get("courseId") ?? undefined;

  if (filter === "wrong" || filter === "favorite") {
    const rows = await prisma.userWordProgress.findMany({
      where: {
        userId: user.id,
        ...(filter === "wrong" ? { everWrong: true } : { isFavorite: true }),
        ...(courseId ? { word: { courseId } } : {}),
      },
      orderBy: filter === "wrong" ? [{ wrongCount: "desc" }, { due: "asc" }] : { createdAt: "desc" },
      take: 200,
      include: {
        word: {
          select: { id: true, text: true, meaning: true, phonetic: true, example: true, courseId: true },
        },
      },
    });
    const list = rows.map((p) => ({
      ...p.word,
      progress: {
        reps: p.reps,
        due: p.due,
        isFavorite: p.isFavorite,
        wrongCount: p.wrongCount,
        everWrong: p.everWrong,
        state: p.state,
      },
    }));
    return ok({ words: dedupeWordsByText(list) });
  }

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

  const list = words.map((w) => {
    const p = map.get(w.id);
    return {
      ...w,
      progress: p
        ? { reps: p.reps, due: p.due, isFavorite: p.isFavorite, wrongCount: p.wrongCount, everWrong: p.everWrong, state: p.state }
        : null,
    };
  });

  return ok({ words: dedupeWordsByText(list) });
}
