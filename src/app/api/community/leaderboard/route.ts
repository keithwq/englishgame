import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ok } from "@/lib/api";

export async function GET() {
  const me = await getCurrentUser();
  const users = await prisma.user.findMany({
    orderBy: [{ xp: "desc" }, { streak: "desc" }],
    take: 20,
    select: { id: true, name: true, avatar: true, xp: true, level: true, streak: true },
  });
  const list = users.map((u, i) => ({ ...u, rank: i + 1, isMe: me?.id === u.id }));
  let myRank: number | null = null;
  if (me) {
    const count = await prisma.user.count({ where: { xp: { gt: me.xp } } });
    myRank = count + 1;
  }
  return ok({ list, myRank, myXp: me?.xp ?? 0 });
}
