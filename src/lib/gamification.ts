import { prisma } from "./db";
import { dateStr, dayDiff, parseDateStr } from "./date";
import { applyPetExp, petExpForLevel } from "./battle";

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
  { code: "first_steps", name: "初出茅庐", desc: "完成第一次学习", icon: "🌱", check: (s: BadgeStats) => s.totalReviews >= 1 },
  { code: "streak_3", name: "坚持三日", desc: "连续学习 3 天", icon: "🔥", check: (s: BadgeStats) => s.streak >= 3 },
  { code: "streak_7", name: "一周达人", desc: "连续学习 7 天", icon: "📅", check: (s: BadgeStats) => s.streak >= 7 },
  { code: "words_50", name: "词汇新星", desc: "累计学习 50 个单词", icon: "⭐", check: (s: BadgeStats) => s.learnedWords >= 50 },
  { code: "words_100", name: "词汇能手", desc: "累计学习 100 个单词", icon: "🌟", check: (s: BadgeStats) => s.learnedWords >= 100 },
  { code: "perfect_10", name: "满分小将", desc: "单轮 10 题全部答对", icon: "💯", check: (s: BadgeStats) => s.perfectRounds >= 1 },
  { code: "level_5", name: "进阶学者", desc: "达到 5 级", icon: "🎖️", check: (s: BadgeStats) => s.level >= 5 },
  { code: "level_10", name: "语言大师", desc: "达到 10 级", icon: "🏆", check: (s: BadgeStats) => s.level >= 10 },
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

// ====== 萌宠 ======
export async function ensurePet(userId: string, species = "fox") {
  let pet = await prisma.pet.findUnique({ where: { userId } });
  if (!pet) {
    pet = await prisma.pet.create({
      data: { userId, species, name: "小语", mood: 80, level: 1, exp: 0 },
    });
  }
  return pet;
}

export async function feedPet(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return { ok: false, reason: "用户不存在" } as const;
  const COST = 5;
  if (user.coins < COST) return { ok: false, reason: "金币不足" } as const;

  const pet = await ensurePet(userId);
  const moodGain = 25;
  const expGain = 15;
  const newMood = Math.min(100, pet.mood + moodGain);
  const grown = applyPetExp(pet.level, pet.exp, expGain);
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { coins: { decrement: COST } } }),
    prisma.pet.update({
      where: { id: pet.id },
      data: { mood: newMood, exp: grown.exp, level: grown.level },
    }),
  ]);
  return { ok: true, mood: newMood, exp: grown.exp, level: grown.level, leveledUp: grown.leveledUp } as const;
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
  return { ...grown, mood: newMood, expNeed: petExpForLevel(grown.level) };
}
