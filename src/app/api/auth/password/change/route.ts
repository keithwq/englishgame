import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  createSession,
  getCurrentUser,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";
import { fail, ok, readJson } from "@/lib/api";
import { isGuestEmail } from "@/lib/membership";
import { authPasswordLimiter, rateLimitResponse } from "@/lib/rateLimit";

const schema = z.object({
  currentPassword: z.string().min(1, "请输入当前密码"),
  newPassword: z
    .string()
    .min(6, "新密码至少 6 位")
    .max(64, "新密码最长 64 位"),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const rl = authPasswordLimiter.check(`user:${user.id}`);
  if (!rl.allowed) {
    return rateLimitResponse(rl, "修改密码操作过于频繁，请稍后再试");
  }

  if (isGuestEmail(user.email)) {
    return fail("游客账号请先绑定正式邮箱后再设置登录密码", 400);
  }

  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "参数错误");
  }

  const { currentPassword, newPassword } = parsed.data;
  if (currentPassword === newPassword) {
    return fail("新密码不能与当前密码相同", 400);
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  });
  if (!dbUser || !(await verifyPassword(currentPassword, dbUser.passwordHash))) {
    return fail("当前密码不正确", 400);
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(newPassword) },
  });
  await createSession(user.id);

  return ok({ changed: true });
}
