import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok, readJson } from "@/lib/api";

const schema = z.object({
  sessionId: z.string(),
  correct: z.boolean(),
});

export async function POST(req: Request) {
  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail("参数错误");

  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const session = await prisma.studySession.findUnique({ where: { id: parsed.data.sessionId } });
  if (!session || session.userId !== user.id) return fail("会话不存在", 404);

  await prisma.$transaction([
    prisma.studySession.update({
      where: { id: session.id },
      data: { total: { increment: 1 }, correct: { increment: parsed.data.correct ? 1 : 0 } },
    }),
    prisma.user.update({
      where: { id: user.id },
      data: { totalReviews: { increment: 1 }, correctReviews: { increment: parsed.data.correct ? 1 : 0 } },
    }),
  ]);
  return ok({ correct: parsed.data.correct });
}
