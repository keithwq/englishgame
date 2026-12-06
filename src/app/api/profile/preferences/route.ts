import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok, readJson } from "@/lib/api";

const schema = z.object({
  ageMode: z.enum(["auto", "fairytale", "campus", "youth", "global"]),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "参数错误");

  await prisma.user.update({
    where: { id: user.id },
    data: { ageMode: parsed.data.ageMode },
  });

  return ok({ ageMode: parsed.data.ageMode });
}
