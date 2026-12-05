// 游戏服务：遭遇组装与权威结算。
// buildEncounter 按关卡配置组好一局战斗（BossGimmick/敌人/宠物技能/题目池），
// settleBattle 以服务端会话数据为准结算奖励、进度、徽章与宠物成长。

import { prisma } from "./db";
import { ensurePet, awardXp, awardCoins, updateStreak, evaluateBadges, gainPetExp } from "./gamification";
import { petBattleKit } from "./battle";
import { enemyByKey } from "@/game/content/enemies";
import { parseEquippedCosmetics } from "@/game/content/cosmetics";
import { MINIGAME_DEFS } from "@/game/content/minigames";
import { KET_WORLD } from "@/game/content/worlds";
import { orderWords } from "@/game/scheduler";
import { enemyHpFor, starsFor, battleRewards } from "@/game/core/rewards";
import type { EncounterConfig, MinigameKey, SentenceUnit, WordEntry } from "@/game/types";

const WORD_SELECT = {
  id: true, text: true, meaning: true, phonetic: true,
  example: true, exampleMeaning: true, frequency: true,
} as const;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function tokenize(sentence: string): string[] {
  return sentence.replace(/[.!?,;:]+$/g, "").split(/\s+/).filter(Boolean);
}

export async function buildEncounter(userId: string, stageId: string): Promise<EncounterConfig> {
  const stage = await prisma.stage.findUnique({ where: { id: stageId }, include: { course: true } });
  if (!stage) throw new Error("关卡不存在");

  const ids = ((stage.wordIds as string[]) ?? []).filter(Boolean);
  let pool = await prisma.word.findMany({ where: { id: { in: ids } }, select: WORD_SELECT });
  if (stage.mode === "boss" && pool.length > 12) pool = shuffle(pool).slice(0, 12);

  const progress = await prisma.userWordProgress.findMany({
    where: { userId, wordId: { in: pool.map((w) => w.id) } },
    select: { wordId: true, due: true, reps: true, wrongCount: true },
  });
  const ordered = orderWords(pool, progress, new Date());

  const def = MINIGAME_DEFS[stage.minigame as MinigameKey] ?? MINIGAME_DEFS.spell;
  const words: WordEntry[] = ordered.map((w) => ({
    id: w.id, text: w.text, meaning: w.meaning,
    phonetic: w.phonetic, example: w.example, exampleMeaning: w.exampleMeaning,
  }));

  const sentences: SentenceUnit[] =
    def.unit === "sentence"
      ? words
          .filter((w) => w.example)
          .map((w) => ({
            wordId: w.id,
            text: w.example!,
            meaning: w.exampleMeaning ?? w.meaning,
            tokens: tokenize(w.example!),
          }))
      : [];

  const unitCount = def.unit === "sentence" ? sentences.length : words.length;
  if (unitCount === 0) throw new Error("该关内容不足，请先补充例句或单词");

  let challengeWords: WordEntry[] = [];
  if (def.key === "spell") {
    const extra = await prisma.word.findMany({
      where: { courseId: stage.courseId, id: { notIn: pool.map((w) => w.id) } },
      orderBy: { frequency: "asc" },
      take: 5,
      select: WORD_SELECT,
    });
    challengeWords = extra.map((w) => ({
      id: w.id, text: w.text, meaning: w.meaning,
      phonetic: w.phonetic, example: w.example, exampleMeaning: w.exampleMeaning,
    }));
  }

  const pet = await ensurePet(userId);
  const kit = petBattleKit(pet);
  const cosmetics = parseEquippedCosmetics(pet.equippedCosmetics);
  const maxHearts = 3 + kit.extraHearts;
  const enemy = enemyByKey(stage.enemyKey);
  const enemyMaxHp = enemyHpFor(unitCount);
  const bossGimmick =
    stage.mode === "boss"
      ? stage.course.code === "ket"
        ? KET_WORLD.chapters[stage.chapterIndex]?.boss.gimmick ?? "erase"
        : "erase"
      : null;

  const session = await prisma.studySession.create({
    data: {
      userId, courseId: stage.courseId, stageId: stage.id, type: "word",
      maxHearts, enemyMaxHp, minigame: def.key,
    },
    select: { id: true },
  });

  return {
    sessionId: session.id,
    stageId: stage.id,
    stageTitle: stage.title,
    chapterTitle: stage.chapterTitle ?? stage.title,
    mode: stage.mode === "boss" ? "boss" : "battle",
    minigame: def.key,
    enemy,
    pet: { ...kit, species: pet.species, cosmetics },
    maxHearts,
    enemyMaxHp,
    words,
    sentences,
    challengeWords,
    bossGimmick,
  };
}

const CHAPTER_BADGES: { shard: string; charm: string; title: string }[] = [
  { shard: "shard_ket_1", charm: "charm_midnight", title: "title_midnight" },
  { shard: "shard_ket_2", charm: "charm_kitchen", title: "title_kitchen" },
  { shard: "shard_ket_3", charm: "charm_upside", title: "title_upside" },
  { shard: "shard_ket_4", charm: "charm_fold", title: "title_fold" },
  { shard: "shard_ket_5", charm: "charm_storm", title: "title_storm" },
  { shard: "shard_ket_6", charm: "charm_armor", title: "title_armor" },
  { shard: "shard_ket_7", charm: "charm_fade", title: "title_fade" },
  { shard: "shard_ket_8", charm: "charm_zero", title: "title_zero" },
];

export async function settleBattle(
  userId: string,
  sessionId: string,
  opts: { stageId?: string | null; bonusGold?: number } = {},
) {
  const session = await prisma.studySession.findUnique({ where: { id: sessionId } });
  if (!session || session.userId !== userId) throw new Error("会话不存在");

  // 结算必须绑定组建遭遇时的关卡：会话已绑定则以会话为准
  const effectiveStageId = session.stageId ?? opts.stageId ?? null;
  if (opts.stageId && session.stageId && opts.stageId !== session.stageId) {
    throw new Error("关卡与会话不匹配");
  }

  if (session.endedAt) {
    return { alreadyCompleted: true, cleared: session.correct > 0, stars: 0, xpEarned: session.xpEarned, coinsEarned: session.coinsEarned };
  }

  const maxHearts = session.maxHearts;
  const heartsLeft = Math.max(0, maxHearts - session.heartsLost);
  const enemyMaxHp = session.enemyMaxHp ?? Math.max(1, session.total);
  const cleared = session.correct >= enemyMaxHp && heartsLeft > 0;
  const stars = starsFor(heartsLeft, maxHearts, cleared);
  const bonusGold = Math.min(Math.max(0, opts.bonusGold ?? 0), session.correct * 5 + 20);
  const rewards = battleRewards(session.correct, stars, cleared, bonusGold);

  // 原子认领会话：并发结算只有一个请求能把 endedAt 从 null 置位，其余直接走幂等返回
  const claim = await prisma.studySession.updateMany({
    where: { id: session.id, userId, endedAt: null },
    data: { endedAt: new Date() },
  });
  if (claim.count === 0) {
    return { alreadyCompleted: true, cleared: session.correct > 0, stars: 0, xpEarned: session.xpEarned, coinsEarned: session.coinsEarned };
  }

  const [xpRes] = await Promise.all([
    awardXp(userId, rewards.xp),
    awardCoins(userId, rewards.coins),
  ]);
  const newStreak = await updateStreak(userId);
  const newBadges = await evaluateBadges(userId);
  const pet = await gainPetExp(userId, rewards.petExp, cleared ? 5 : -3);

  await prisma.studySession.update({
    where: { id: session.id },
    data: { xpEarned: rewards.xp, coinsEarned: rewards.coins },
  });

  let nextStage: { id: string; title: string } | null = null;
  let awarded: { code: string }[] = [];
  if (effectiveStageId) {
    const stage = await prisma.stage.findUnique({ where: { id: effectiveStageId } });
    if (stage && stage.courseId === session.courseId) {
      const existing = await prisma.stageProgress.findUnique({
        where: { userId_stageId: { userId, stageId: stage.id } },
      });
      const bestStars = Math.max(existing?.bestStars ?? 0, stars);
      await prisma.stageProgress.upsert({
        where: { userId_stageId: { userId, stageId: stage.id } },
        update: {
          attempts: { increment: 1 },
          stars,
          bestStars,
          clearedAt: bestStars > 0 ? existing?.clearedAt ?? new Date() : null,
        },
        create: {
          userId, stageId: stage.id, stars, bestStars,
          attempts: 1, clearedAt: bestStars > 0 ? new Date() : null,
        },
      });

      if (stage.mode === "boss" && cleared) {
        const set = CHAPTER_BADGES[stage.chapterIndex];
        if (set) {
          const codes = [set.shard, set.charm, set.title];
          const owned = await prisma.badge.findMany({ where: { userId, code: { in: codes } }, select: { code: true } });
          const ownedSet = new Set(owned.map((b) => b.code));
          const missing = codes.filter((code) => !ownedSet.has(code));
          if (missing.length > 0) {
            await prisma.badge.createMany({ data: missing.map((code) => ({ userId, code })) });
            awarded = missing.map((code) => ({ code }));
          }
        }
      }

      const next = await prisma.stage.findFirst({
        where: { courseId: stage.courseId, sortOrder: { gt: stage.sortOrder } },
        orderBy: { sortOrder: "asc" },
        select: { id: true, title: true },
      });
      nextStage = next;
    }
  }

  return {
    cleared, stars, heartsLeft, heartsMax: maxHearts,
    correct: session.correct, total: session.total,
    accuracy: Math.round((session.correct / Math.max(1, session.total)) * 100),
    xpEarned: rewards.xp, coinsEarned: rewards.coins,
    leveledUp: xpRes.leveledUp, newLevel: xpRes.newLevel,
    newStreak,
    newBadges: newBadges.map((b) => ({ code: b.code, name: b.name, icon: b.icon })),
    awarded,
    pet: { level: pet.level, exp: pet.exp, expNeed: pet.expNeed, mood: pet.mood, leveledUp: pet.leveledUp, xpGain: rewards.petExp },
    nextStage,
  };
}