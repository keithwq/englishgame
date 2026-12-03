import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { createNewCard, cardToScalar } from "@/lib/fsrs";
import { fail, ok } from "@/lib/api";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  let p = await prisma.userWordProgress.findUnique({
    where: { userId_wordId: { userId: user.id, wordId: id } },
  });
  if (!p) {
    const card = createNewCard();
    const s = cardToScalar(card);
    p = await prisma.userWordProgress.create({
      data: { userId: user.id, wordId: id, ...s, card: card as unknown as object, isFavorite: true },
    });
    return ok({ isFavorite: true });
  }
  const next = !p.isFavorite;
  await prisma.userWordProgress.update({ where: { id: p.id }, data: { isFavorite: next } });
  return ok({ isFavorite: next });
}
