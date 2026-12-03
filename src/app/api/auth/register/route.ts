import { z } from "zod";
import { prisma } from "@/lib/db";
import { createSession, hashPassword } from "@/lib/auth";
import { ensurePet } from "@/lib/gamification";
import { fail, ok, readJson } from "@/lib/api";

const schema = z.object({
  email: z.string().email("邮箱格式不正确"),
  name: z.string().min(1, "昵称不能为空").max(20, "昵称最长 20 字"),
  password: z.string().min(6, "密码至少 6 位").max(64),
});

export async function POST(req: Request) {
  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "参数错误");
  }
  const { email, name, password } = parsed.data;

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return fail("该邮箱已注册", 409);

  const user = await prisma.user.create({
    data: {
      email,
      name,
      passwordHash: await hashPassword(password),
      avatar: "🦊",
    },
    select: { id: true, email: true, name: true, avatar: true, xp: true, coins: true, level: true, streak: true },
  });
  await ensurePet(user.id);
  await createSession(user.id);
  return ok({ user });
}
