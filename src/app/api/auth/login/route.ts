import { z } from "zod";
import { prisma } from "@/lib/db";
import { createSession, verifyPassword } from "@/lib/auth";
import { ensurePet } from "@/lib/gamification";
import { fail, ok, readJson } from "@/lib/api";
import { authLoginLimiter, getClientIp, rateLimitResponse } from "@/lib/rateLimit";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: Request) {
  const rl = authLoginLimiter.check(`ip:${getClientIp(req)}`);
  if (!rl.allowed) {
    return rateLimitResponse(rl, "登录尝试过于频繁，请稍后再试");
  }

  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail("邮箱或密码格式不正确");

  const { email, password } = parsed.data;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return fail("邮箱或密码错误", 401);
  }
  await ensurePet(user.id);
  await createSession(user.id);
  return ok({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      avatar: user.avatar,
      xp: user.xp,
      coins: user.coins,
      level: user.level,
      streak: user.streak,
    },
  });
}
