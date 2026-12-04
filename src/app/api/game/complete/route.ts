import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok, readJson } from "@/lib/api";
import { settleBattle } from "@/lib/game-service";

const schema = z.object({
  sessionId: z.string(),
  stageId: z.string().optional(),
  bonusGold: z.number().int().min(0).max(100).optional(),
});

export async function POST(req: Request) {
  const body = await readJson<z.infer<typeof schema>>(req);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail("参数错误");
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);
  try {
    const summary = await settleBattle(user.id, parsed.data.sessionId, {
      stageId: parsed.data.stageId ?? null,
      bonusGold: parsed.data.bonusGold,
    });
    return ok(summary);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "结算失败");
  }
}