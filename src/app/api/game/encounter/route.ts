import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok, readJson } from "@/lib/api";
import { buildEncounter } from "@/lib/game-service";

const schema = z.object({ stageId: z.string() });

export async function POST(req: Request) {
  const body = await readJson<z.infer<typeof schema>>(req);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail("参数错误");
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);
  try {
    const encounter = await buildEncounter(user.id, parsed.data.stageId);
    return ok(encounter);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "加载失败");
  }
}