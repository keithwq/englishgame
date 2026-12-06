import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok, readJson } from "@/lib/api";
import { awardCoins, awardXp } from "@/lib/gamification";
import { recordAdventureWordResults } from "@/lib/memory-sync";

const schema = z.object({
  amount: z.number().int().min(0).max(10),
  starlight: z.number().int().min(0).max(20).optional(),
  spoken: z.boolean().optional(),
  mode: z.enum(["voice", "quiet"]).optional(),
  word: z.string().trim().min(1).max(40).optional(),
  meaning: z.string().trim().max(80).optional(),
  courseCode: z.string().trim().min(1).max(32).optional(),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "参数错误");

  const starlightGain = parsed.data.starlight ?? 0;

  if (parsed.data.amount > 0) {
    await awardCoins(user.id, parsed.data.amount);
  }
  if (starlightGain > 0) {
    await awardXp(user.id, starlightGain);
  }

  let inscribed = 0;
  if (parsed.data.word) {
    inscribed = await recordAdventureWordResults(
      user.id,
      parsed.data.courseCode ?? "ket",
      [
        {
          word: parsed.data.word,
          meaning: parsed.data.meaning,
          correct: parsed.data.mode ? true : (parsed.data.spoken ?? true),
          elapsedMs: 3000,
        },
      ],
    );
  }
  const updated = await prisma.user.findUnique({
    where: { id: user.id },
    select: { coins: true, xp: true },
  });

  return ok({
    totalCoins: updated?.coins ?? user.coins + parsed.data.amount,
    totalStarlight: updated?.xp ?? user.xp + starlightGain,
    starlightEarned: starlightGain,
    inscribed,
  });
}
