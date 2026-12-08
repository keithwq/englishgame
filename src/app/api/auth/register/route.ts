import { z } from "zod";
import { prisma } from "@/lib/db";
import { createSession, getCurrentUser, hashPassword } from "@/lib/auth";
import { ensurePet } from "@/lib/gamification";
import { fail, ok, readJson } from "@/lib/api";
import { isGuestEmail } from "@/lib/membership";
import { authRegisterLimiter, getClientIp, rateLimitResponse } from "@/lib/rateLimit";

const schema = z.object({
  email: z.string().trim().email("邮箱格式不正确"),
  name: z.string().trim().min(1, "昵称不能为空").max(20, "昵称最长 20 字"),
  password: z.string().min(6, "密码至少 6 位").max(64),
  agreedTerms: z.literal(true, {
    message: "请先阅读并同意用户协议、隐私政策与儿童个人信息保护说明",
  }),
});

export async function POST(req: Request) {
  const rl = authRegisterLimiter.check(`ip:${getClientIp(req)}`);
  if (!rl.allowed) {
    return rateLimitResponse(rl, "注册请求过于频繁，请稍后再试");
  }

  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "参数错误");
  }

  const email = parsed.data.email.toLowerCase();
  const { name, password } = parsed.data;

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return fail("该邮箱已注册", 409);

  const currentUser = await getCurrentUser();
  if (currentUser && isGuestEmail(currentUser.email)) {
    const upgraded = await prisma.user.update({
      where: { id: currentUser.id },
      data: {
        email,
        name,
        passwordHash: await hashPassword(password),
      },
      select: {
        id: true,
        email: true,
        name: true,
        avatar: true,
        xp: true,
        coins: true,
        level: true,
        streak: true,
      },
    });
    await ensurePet(upgraded.id);
    await createSession(upgraded.id);
    return ok({ user: upgraded, upgradedFromGuest: true });
  }

  const user = await prisma.user.create({
    data: {
      email,
      name,
      passwordHash: await hashPassword(password),
      avatar: "🦊",
    },
    select: {
      id: true,
      email: true,
      name: true,
      avatar: true,
      xp: true,
      coins: true,
      level: true,
      streak: true,
    },
  });
  await ensurePet(user.id);
  await createSession(user.id);
  return ok({ user, upgradedFromGuest: false });
}
