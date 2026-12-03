import { prisma } from "@/lib/db";
import { ok } from "@/lib/api";

export async function GET() {
  const items = await prisma.checkIn.findMany({
    orderBy: { createdAt: "desc" },
    take: 30,
    include: { user: { select: { name: true, avatar: true } } },
  });
  return ok({
    feed: items.map((c) => ({
      id: c.id,
      name: c.user.name,
      avatar: c.user.avatar,
      day: c.day,
      xp: c.xp,
      message: c.message,
      createdAt: c.createdAt,
    })),
  });
}
