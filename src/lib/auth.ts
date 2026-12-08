import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { prisma } from "./db";
import { effectiveMembershipTier, isActiveVip } from "./membership";

const COOKIE_NAME = "yc_session";
export const DEV_DEFAULT_JWT_SECRET =
  "dev-secret-change-me-please-32chars-minimum-2026";
const EXPIRES_DAYS = Number(process.env.JWT_EXPIRES_DAYS || 30);

/**
 * 校验并解析 JWT 签名密钥：
 * - 非生产环境或 Next.js 静态构建阶段（phase-production-build）允许回退开发密钥；
 * - 生产运行时强制要求 JWT_SECRET >= 32 位且禁止沿用默认开发占位值。
 */
export function resolveJwtSecret(env: NodeJS.ProcessEnv = process.env): Uint8Array {
  const raw = (env.JWT_SECRET ?? "").trim();
  const isProdRuntime =
    env.NODE_ENV === "production" && env.NEXT_PHASE !== "phase-production-build";

  if (isProdRuntime) {
    if (!raw || raw.length < 32) {
      throw new Error(
        "生产环境启动失败：必须配置长度不少于 32 个字符的随机 JWT_SECRET。",
      );
    }
    if (
      raw === DEV_DEFAULT_JWT_SECRET ||
      /^(dev-secret|change[-_]?me)/i.test(raw)
    ) {
      throw new Error(
        "生产环境启动失败：JWT_SECRET 不能使用默认开发密钥或占位文本。",
      );
    }
  }

  return new TextEncoder().encode(raw || DEV_DEFAULT_JWT_SECRET);
}

function getJwtSecret(): Uint8Array {
  return resolveJwtSecret(process.env);
}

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
    .sign(getJwtSecret());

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
  membershipExpiresAt: Date | null;
  isVip: boolean;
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
    const { payload } = await jwtVerify(token, getJwtSecret());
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
        membershipExpiresAt: true,
        activeCourseId: true,
        onboardingDone: true,
        onboardingVersion: true,
        ageMode: true,
        blindBoxPity: true,
      },
    });
    if (!user) return null;
    const isVip = isActiveVip(user);
    return {
      ...user,
      membershipTier: effectiveMembershipTier(user),
      isVip,
    };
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
