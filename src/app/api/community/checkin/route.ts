import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { awardXp, updateStreak } from "@/lib/gamification";
import { dateStr } from "@/lib/date";
import { fail, ok, readJson } from "@/lib/api";

const schema = z.object({ message: z.string().max(50).optional() });

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);
  const body = (await readJson<z.infer<typeof schema>>(req)) ?? {};
  const message = body.message?.trim() || undefined;
  const today = dateStr();

  const existing = await prisma.checkIn.findUnique({ where: { userId_day: { userId: user.id, day: today } } });
  if (existing) {
    if (message && message !== existing.message) {
      await prisma.checkIn.update({ where: { id: existing.id }, data: { message } });
    }
    return ok({ alreadyChecked: true, day: today, xp: existing.xp });
  }

  const xp = 5;
  await prisma.checkIn.create({ data: { userId: user.id, day: today, xp, message } });
  await awardXp(user.id, xp);
  const streak = await updateStreak(user.id);
  return ok({ alreadyChecked: false, day: today, xp, streak });
}
