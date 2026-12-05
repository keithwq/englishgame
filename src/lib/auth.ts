import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { prisma } from "./db";

const COOKIE_NAME = "yc_session";
const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "dev-secret-change-me-please-32chars-minimum-2026",
);
const EXPIRES_DAYS = Number(process.env.JWT_EXPIRES_DAYS || 30);

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSession(userId: string): Promise<void> {
  const token = await new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${EXPIRES_DAYS}d`)
    .sign(SECRET);

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: EXPIRES_DAYS * 86400,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  avatar: string;
  xp: number;
  coins: number;
  level: number;
  streak: number;
  totalReviews: number;
  correctReviews: number;
  membershipTier: string;
  activeCourseId: string | null;
  onboardingDone: boolean;
  onboardingVersion: number;
  ageMode: string;
  blindBoxPity: number;
};

export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, SECRET);
    const userId = payload.sub as string | undefined;
    if (!userId) return null;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        avatar: true,
        xp: true,
        coins: true,
        level: true,
        streak: true,
        totalReviews: true,
        correctReviews: true,
        membershipTier: true,
        activeCourseId: true,
        onboardingDone: true,
        onboardingVersion: true,
        ageMode: true,
        blindBoxPity: true,
      },
    });
    return user;
  } catch {
    return null;
  }
}

// 在路由处理里调用：未登录直接抛错，由调用方捕获返回 401
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  return user;
}
