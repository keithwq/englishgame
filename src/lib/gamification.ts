import { prisma } from "./db";
import { dateStr, dayDiff, parseDateStr } from "./date";
import { applyPetExp, petExpForLevel } from "./battle";
import {
  DEFAULT_EQUIPPED_COSMETICS,
  STARTER_COSMETIC_KEYS,
  parseEquippedCosmetics,
  parseUnlockedSpecies,
} from "@/game/content/cosmetics";
import { defaultEnglishPetName } from "./petName";

export { petExpForLevel };

// ====== 等级与 XP ======
// 升级所需累计 XP：level L 需要 50 * L * (L-1)
export function cumulativeXpForLevel(level: number): number {
  return 50 * level * (level - 1);
}

export function levelFromXp(xp: number): number {
  let level = 1;
  while (cumulativeXpForLevel(level + 1) <= xp) level++;
  return level;
}

export function xpProgress(xp: number) {
  const level = levelFromXp(xp);
  const cur = cumulativeXpForLevel(level);
  const next = cumulativeXpForLevel(level + 1);
  return {
    level,
    cur,
    next,
    into: xp - cur,
    need: next - cur,
    pct: next === cur ? 100 : Math.min(100, Math.round(((xp - cur) / (next - cur)) * 100)),
  };
}

export async function awardXp(userId: string, amount: number) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return { leveledUp: false, newLevel: 1, newXp: 0 };
  const newXp = user.xp + amount;
  const oldLevel = user.level;
  const newLevel = levelFromXp(newXp);
  await prisma.user.update({
    where: { id: userId },
    data: { xp: newXp, level: newLevel },
  });
  return { leveledUp: newLevel > oldLevel, newLevel, newXp };
}

export async function awardCoins(userId: string, amount: number) {
  await prisma.user.update({
    where: { id: userId },
    data: { coins: { increment: Math.max(0, amount) } },
  });
}

// ====== 连续打卡 streak ======
export async function updateStreak(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return 0;
  const today = dateStr();
  if (user.lastStudyDay === today) return user.streak; // 今天已打过卡

  let newStreak = 1;
  if (user.lastStudyDay) {
    const diff = dayDiff(parseDateStr(user.lastStudyDay), parseDateStr(today));
    if (diff === 1) newStreak = user.streak + 1;
  }
  await prisma.user.update({
    where: { id: userId },
    data: { streak: newStreak, lastStudyDay: today },
  });
  return newStreak;
}

// ====== 徽章 ======
type BadgeStats = {
  totalReviews: number;
  learnedWords: number;
  streak: number;
  level: number;
  perfectRounds: number;
};

export const BADGE_DEFS = [
  { code: "first_steps", name: "初出茅庐", desc: "首次将星语词印刻入篇章", icon: "🌱", check: (s: BadgeStats) => s.totalReviews >= 1 },
  { code: "streak_3", name: "坚持三日", desc: "连续 3 天翻开星语编年史", icon: "🔥", check: (s: BadgeStats) => s.streak >= 3 },
  { code: "streak_7", name: "一周达人", desc: "连续 7 天守护星语花园", icon: "📅", check: (s: BadgeStats) => s.streak >= 7 },
  { code: "words_50", name: "词汇新星", desc: "在旅程中铭刻 50 个星语词印", icon: "⭐", check: (s: BadgeStats) => s.learnedWords >= 50 },
  { code: "words_100", name: "词汇能手", desc: "在旅程中铭刻 100 个星语词印", icon: "🌟", check: (s: BadgeStats) => s.learnedWords >= 100 },
  { code: "perfect_10", name: "满分小将", desc: "单次对峙达成全命中连击", icon: "💯", check: (s: BadgeStats) => s.perfectRounds >= 1 },
  { code: "level_5", name: "进阶学者", desc: "星语旅人晋升至 Lv.5", icon: "🎖️", check: (s: BadgeStats) => s.level >= 5 },
  { code: "level_10", name: "语言大师", desc: "星语旅人晋升至 Lv.10", icon: "🏆", check: (s: BadgeStats) => s.level >= 10 },
] as const;

export async function evaluateBadges(userId: string) {
  const [user, learnedWords, perfectRounds] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.userWordProgress.count({ where: { userId, reps: { gt: 0 } } }),
    prisma.studySession.count({
      where: { userId, type: "word", total: { gte: 10 }, correct: { gte: 10 } },
    }),
  ]);
  if (!user) return [];
  const stats: BadgeStats = {
    totalReviews: user.totalReviews,
    learnedWords,
    streak: user.streak,
    level: user.level,
    perfectRounds,
  };
  const earned = BADGE_DEFS.filter((d) => d.check(stats)).map((d) => d.code);
  const existing = await prisma.badge.findMany({ where: { userId } });
  const existingSet = new Set(existing.map((b) => b.code));
  const newly = earned.filter((c) => !existingSet.has(c));
  if (newly.length > 0) {
    await prisma.badge.createMany({
      data: newly.map((code) => ({ userId, code })),
    });
  }
  return newly.map((code) => BADGE_DEFS.find((d) => d.code === code)!);
}

// ====== 萌宠与语灵装扮 ======
const PET_INTERACT_COOLDOWN_MS = 5 * 60 * 1000;

export async function ensureStarterCosmetics(userId: string) {
  const existing = await prisma.userCosmetic.findMany({
    where: { userId, cosmeticKey: { in: [...STARTER_COSMETIC_KEYS] } },
    select: { cosmeticKey: true },
  });
  const owned = new Set(existing.map((c) => c.cosmeticKey));
  const missing = STARTER_COSMETIC_KEYS.filter((k) => !owned.has(k));
  if (missing.length > 0) {
    await prisma.userCosmetic.createMany({
      data: missing.map((cosmeticKey) => ({ userId, cosmeticKey })),
    });
  }
}

export async function ensurePet(userId: string, species = "fox") {
  await ensureStarterCosmetics(userId);
  let pet = await prisma.pet.findUnique({ where: { userId } });
  if (!pet) {
    pet = await prisma.pet.create({
      data: {
        userId,
        species,
        name: defaultEnglishPetName(species),
        mood: 80,
        level: 1,
        exp: 0,
        unlockedSpecies: [species],
        equippedCosmetics: DEFAULT_EQUIPPED_COSMETICS,
      },
    });
    return pet;
  }

  const patch: Record<string, unknown> = {};
  if (pet.unlockedSpecies == null) {
    patch.unlockedSpecies = parseUnlockedSpecies(null, pet.species);
  }
  if (pet.equippedCosmetics == null) {
    patch.equippedCosmetics = DEFAULT_EQUIPPED_COSMETICS;
  }
  if (Object.keys(patch).length > 0) {
    pet = await prisma.pet.update({ where: { id: pet.id }, data: patch });
  }
  return pet;
}

export async function ensureActiveCourse(userId: string) {
  const [user, courses, unlocks] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { activeCourseId: true, membershipTier: true, membershipExpiresAt: true },
    }),
    prisma.course.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.userCourseUnlock.findMany({ where: { userId }, select: { courseId: true } }),
  ]);
  if (courses.length === 0) return { activeCourse: null, courses, unlockedIds: new Set<string>() };

  const unlockedIds = new Set(unlocks.map((u) => u.courseId));
  let activeCourse = courses.find((c) => c.id === user?.activeCourseId) ?? null;

  if (!activeCourse) {
    const lastSession = await prisma.studySession.findFirst({
      where: { userId, courseId: { not: null } },
      orderBy: { startedAt: "desc" },
      select: { courseId: true },
    });
    activeCourse =
      courses.find((c) => c.id === lastSession?.courseId) ??
      courses.find((c) => c.code === "ket") ??
      courses[0];

    await prisma.user.update({
      where: { id: userId },
      data: { activeCourseId: activeCourse.id },
    });
  }

  if (unlockedIds.size === 0 && activeCourse) {
    await prisma.userCourseUnlock.upsert({
      where: { userId_courseId: { userId, courseId: activeCourse.id } },
      update: {},
      create: { userId, courseId: activeCourse.id, source: "initial" },
    });
    unlockedIds.add(activeCourse.id);
  }

  return { activeCourse, courses, unlockedIds };
}

/** 免费互动摸摸语灵：不扣金币，5 分钟冷却，恢复心情与少量经验 */
export async function feedPet(userId: string) {
  const pet = await ensurePet(userId);
  const now = new Date();
  if (pet.feedCooldownUntil && pet.feedCooldownUntil > now) {
    const waitSec = Math.ceil((pet.feedCooldownUntil.getTime() - now.getTime()) / 1000);
    return { ok: false, reason: `语灵正满足呢，${waitSec} 秒后再来互动吧` } as const;
  }

  const moodGain = 20;
  const expGain = 10;
  const newMood = Math.min(100, pet.mood + moodGain);
  const grown = applyPetExp(pet.level, pet.exp, expGain);
  const cooldownUntil = new Date(now.getTime() + PET_INTERACT_COOLDOWN_MS);
  await prisma.pet.update({
    where: { id: pet.id },
    data: {
      mood: newMood,
      exp: grown.exp,
      level: grown.level,
      feedCooldownUntil: cooldownUntil,
    },
  });
  return {
    ok: true,
    mood: newMood,
    exp: grown.exp,
    level: grown.level,
    leveledUp: grown.leveledUp,
    cooldownUntil: cooldownUntil.toISOString(),
  } as const;
}

/** 战斗结算：宠物陪练获得经验，胜利时心情提升 */
export async function gainPetExp(userId: string, amount: number, moodDelta = 0) {
  const pet = await ensurePet(userId);
  const grown = applyPetExp(pet.level, pet.exp, amount);
  const newMood = Math.max(0, Math.min(100, pet.mood + moodDelta));
  await prisma.pet.update({
    where: { id: pet.id },
    data: { exp: grown.exp, level: grown.level, mood: newMood },
  });
  return { ...grown, mood: newMood, expNeed: petExpForLevel(grown.level), cosmetics: parseEquippedCosmetics(pet.equippedCosmetics) };
}
