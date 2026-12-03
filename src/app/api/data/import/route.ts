import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { createNewCard, cardToScalar, reviveCard, reviewCard } from "@/lib/fsrs";
import { fail, ok, readJson } from "@/lib/api";

const schema = z.object({
  data: z.any(),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);
  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");

  const data = body.data as any;
  let importedProgress = 0;
  let importedBooks = 0;

  // 恢复单词进度（仅合并到当前库已存在的单词）
  if (Array.isArray(data?.progress)) {
    const wordIds = data.progress.map((p: any) => p.wordId).filter(Boolean);
    const existing = await prisma.word.findMany({ where: { id: { in: wordIds } }, select: { id: true } });
    const existSet = new Set(existing.map((w) => w.id));
    for (const p of data.progress) {
      if (!p.wordId || !existSet.has(p.wordId)) continue;
      const card = createNewCard();
      const scalar = cardToScalar(card);
      await prisma.userWordProgress.upsert({
        where: { userId_wordId: { userId: user.id, wordId: p.wordId } },
        update: {
          reps: p.reps ?? scalar.reps,
          wrongCount: p.wrongCount ?? 0,
          isFavorite: Boolean(p.isFavorite),
          everWrong: Boolean(p.everWrong),
        },
        create: {
          userId: user.id,
          wordId: p.wordId,
          ...scalar,
          card: card as unknown as object,
          reps: p.reps ?? 0,
          wrongCount: p.wrongCount ?? 0,
          isFavorite: Boolean(p.isFavorite),
          everWrong: Boolean(p.everWrong),
        },
      });
      importedProgress++;
    }
  }

  // 恢复自定义词书
  if (Array.isArray(data?.customBooks)) {
    for (const b of data.customBooks) {
      await prisma.customWordBook.create({
        data: { userId: user.id, name: String(b.name ?? "导入词书"), words: b.words as unknown as object },
      });
      importedBooks++;
    }
  }

  // 恢复徽章
  if (Array.isArray(data?.badges)) {
    for (const b of data.badges) {
      await prisma.badge.upsert({
        where: { userId_code: { userId: user.id, code: b.code } },
        update: {},
        create: { userId: user.id, code: b.code },
      });
    }
  }

  return ok({ importedProgress, importedBooks, message: "数据合并完成" });
}
