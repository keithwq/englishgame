import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok, readJson } from "@/lib/api";

const schema = z.object({
  courseId: z.string().min(1),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "参数错误");

  const { courseId } = parsed.data;
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) return fail("课程不存在", 404);

  if (user.membershipTier !== "vip") {
    const unlock = await prisma.userCourseUnlock.findUnique({
      where: { userId_courseId: { userId: user.id, courseId } },
    });
    if (!unlock) return fail("请先解锁该课程", 403);
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { activeCourseId: courseId },
  });

  return ok({ activeCourseId: courseId });
}
