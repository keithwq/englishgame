import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/db";
import { createSession, hashPassword } from "@/lib/auth";
import { ensurePet, ensureStarterCosmetics } from "@/lib/gamification";
import { ok } from "@/lib/api";
import { authGuestLimiter, getClientIp, rateLimitResponse } from "@/lib/rateLimit";

export async function POST(req: Request) {
  const rl = authGuestLimiter.check(`ip:${getClientIp(req)}`);
  if (!rl.allowed) {
    return rateLimitResponse(rl, "试玩创建过于频繁，请稍后再试");
  }
  const guestEmail = `guest_${randomUUID()}@guest.lexipet.local`;
  const passwordHash = await hashPassword(randomUUID());

  const courses = await prisma.course.findMany({
    orderBy: { sortOrder: "asc" },
    select: { id: true, code: true },
  });
  const defaultCourse = courses.find((c) => c.code === "ket") ?? courses[0] ?? null;

  const user = await prisma.user.create({
    data: {
      email: guestEmail,
      name: "星语旅人",
      passwordHash,
      avatar: "🦊",
      activeCourseId: defaultCourse?.id ?? null,
      onboardingDone: false,
      onboardingVersion: 1,
      ageMode: "auto",
    },
    select: { id: true, name: true },
  });

  if (defaultCourse) {
    await prisma.userCourseUnlock.upsert({
      where: { userId_courseId: { userId: user.id, courseId: defaultCourse.id } },
      update: {},
      create: { userId: user.id, courseId: defaultCourse.id, source: "initial" },
    });
  }

  await ensurePet(user.id, "fox");
  await ensureStarterCosmetics(user.id);
  await createSession(user.id);

  return ok({ user });
}
