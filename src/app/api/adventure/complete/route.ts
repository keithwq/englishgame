import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok, readJson } from "@/lib/api";
import { awardCoins, awardXp, ensurePet, evaluateBadges, gainPetExp, updateStreak } from "@/lib/gamification";
import { capturedSpiritForStage, parseUnlockedSpecies } from "@/game/content/cosmetics";
import {
  CAMPAIGN_BOSSES,
  computeAuthoritativeBattleSettlement,
  findCampaignStage,
} from "@/game/campaign";
import { computeTrialSettlement, DAILY_TRIAL_NODE_KEY } from "@/game/dailyTrial";
import { computeChapterTwoSettlement, isChapterTwoTopicNode } from "@/game/chapterTwo";
import { recordAdventureWordResults } from "@/lib/memory-sync";
import { computeSessionDurationSec, encodeSessionAttribution } from "@/lib/studyReport";
import { getUserWeakWords } from "@/lib/weak-words";

const wordResultSchema = z.object({
  word: z.string().min(1),
  meaning: z.string().optional(),
  phonetic: z.string().optional(),
  correct: z.boolean(),
  elapsedMs: z.number().nonnegative().optional(),
});

const schema = z.object({
  nodeKey: z.string().min(1),
  courseCode: z.string().min(1),
  score: z.number().int().min(0).max(100),
  stars: z.number().int().min(0).max(3),
  cleared: z.boolean(),
  hearts: z.number().int().min(0).max(5).optional(),
  maxHearts: z.number().int().min(1).max(5).optional(),
  mistakes: z.number().int().min(0).max(50).optional(),
  durationSec: z.number().int().min(0).max(7200).optional(),
  wrongCount: z.number().int().min(0).max(100).optional(),
  timeoutCount: z.number().int().min(0).max(100).optional(),
  wordResults: z.array(wordResultSchema).max(50).optional(),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "参数错误");

  const {
    nodeKey,
    courseCode,
    score,
    stars,
    cleared,
    hearts,
    maxHearts,
    mistakes,
    durationSec,
    wrongCount,
    timeoutCount,
    wordResults,
  } = parsed.data;

  const courseRow = await prisma.course.findFirst({
    where: { code: courseCode },
    select: { id: true },
  });
  const weakCourseId = courseRow?.id ?? user.activeCourseId ?? "";

  const userId = user.id;
  const userActiveCourseId = user.activeCourseId;

  async function logStudySession(opts: {
    sessionType: "daily_trial" | "adventure";
    modeTag: string;
    xpEarned: number;
    coinsEarned: number;
    didClear: boolean;
  }) {
    const endedAt = new Date();
    const safeDur = Math.max(1, Math.min(7200, durationSec ?? 30));
    const startedAt = new Date(endedAt.getTime() - safeDur * 1000);
    const total = wordResults?.length ?? 0;
    const correct = wordResults?.filter((w) => w.correct).length ?? 0;
    const safeMaxHearts = maxHearts ?? 3;
    const safeHearts = hearts ?? (opts.didClear ? safeMaxHearts : 0);
    const heartsLost = Math.max(0, safeMaxHearts - safeHearts);
    const fallbackWrong = wrongCount ?? Math.max(0, (mistakes ?? 0) - (timeoutCount ?? 0));
    await prisma.studySession.create({
      data: {
        userId,
        courseId: courseRow?.id ?? userActiveCourseId ?? null,
        stageId: nodeKey,
        type: opts.sessionType,
        startedAt,
        endedAt,
        correct,
        total,
        xpEarned: opts.xpEarned,
        coinsEarned: opts.coinsEarned,
        maxHearts: safeMaxHearts,
        heartsLost,
        minigame: encodeSessionAttribution(opts.modeTag, fallbackWrong, timeoutCount ?? 0),
      },
    });
  }

  async function getTodayStudySeconds(): Promise<number> {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const rows = await prisma.studySession.findMany({
      where: {
        userId,
        startedAt: { gte: todayStart },
        endedAt: { not: null },
      },
      select: { startedAt: true, endedAt: true },
    });
    return rows.reduce(
      (sum, s) => sum + computeSessionDurationSec(s.startedAt, s.endedAt),
      0,
    );
  }

  if (nodeKey === DAILY_TRIAL_NODE_KEY) {
    const trial = computeTrialSettlement({
      cleared,
      clientStars: stars,
      clientScore: score,
      wordResults,
      hearts,
      maxHearts,
      mistakes,
      totalBeats: Math.max(4, wordResults?.length ?? 6),
    });
    const recordedWords = await recordAdventureWordResults(user.id, courseCode, wordResults ?? []);

    if (!trial.cleared) {
      const [xpRes, pet, weakWords] = await Promise.all([
        awardXp(user.id, trial.xpEarned),
        gainPetExp(user.id, trial.petXpEarned, 0),
        getUserWeakWords(user.id, weakCourseId, 6),
        logStudySession({
          sessionType: "daily_trial",
          modeTag: "daily_trial",
          xpEarned: trial.xpEarned,
          coinsEarned: 0,
          didClear: false,
        }),
      ]);
      await evaluateBadges(user.id);
      const todayStudySeconds = await getTodayStudySeconds();
      return ok({
        isDailyTrial: true,
        cleared: false,
        stars: 0,
        score: trial.score,
        coinsEarned: 0,
        xpEarned: trial.xpEarned,
        petXpEarned: trial.petXpEarned,
        totalCoins: user.coins,
        totalXp: xpRes.newXp,
        leveledUp: xpRes.leveledUp,
        newLevel: xpRes.newLevel,
        firstBossCollect: false,
        recordedWords,
        weakWords,
        pet,
        todayStudySeconds,
      });
    }

    const [xpRes] = await Promise.all([
      awardXp(user.id, trial.xpEarned),
      awardCoins(user.id, trial.coinsEarned),
      logStudySession({
        sessionType: "daily_trial",
        modeTag: "daily_trial",
        xpEarned: trial.xpEarned,
        coinsEarned: trial.coinsEarned,
        didClear: true,
      }),
    ]);
    const [newStreak, newBadges, latestUser, weakWords, todayStudySeconds] = await Promise.all([
      updateStreak(user.id),
      evaluateBadges(user.id),
      prisma.user.findUnique({ where: { id: user.id }, select: { coins: true } }),
      getUserWeakWords(user.id, weakCourseId, 6),
      getTodayStudySeconds(),
    ]);
    const pet = await gainPetExp(user.id, trial.petXpEarned, 4);

    return ok({
      isDailyTrial: true,
      cleared: true,
      isFirstClear: false,
      stars: trial.stars,
      score: trial.score,
      coinsEarned: trial.coinsEarned,
      xpEarned: trial.xpEarned,
      petXpEarned: trial.petXpEarned,
      totalCoins: latestUser?.coins ?? user.coins + trial.coinsEarned,
      totalXp: xpRes.newXp,
      leveledUp: xpRes.leveledUp,
      newLevel: xpRes.newLevel,
      newStreak,
      newBadges,
      firstBossCollect: false,
      newlyCapturedSpirit: null,
      capturedSpirit: null,
      recordedWords,
      weakWords,
      pet,
      todayStudySeconds,
    });
  }

  if (isChapterTwoTopicNode(nodeKey)) {
    const ch2 = computeChapterTwoSettlement({
      cleared,
      clientStars: stars,
      clientScore: score,
      wordResults,
      hearts,
      maxHearts,
      mistakes,
      totalBeats: Math.max(4, wordResults?.length ?? 6),
    });
    const recordedWords = await recordAdventureWordResults(user.id, courseCode, wordResults ?? []);

    if (!ch2.cleared) {
      const [xpRes, pet, weakWords] = await Promise.all([
        awardXp(user.id, ch2.xpEarned),
        gainPetExp(user.id, ch2.petXpEarned, 0),
        getUserWeakWords(user.id, weakCourseId, 6),
        logStudySession({
          sessionType: "adventure",
          modeTag: "chapter2_topic",
          xpEarned: ch2.xpEarned,
          coinsEarned: 0,
          didClear: false,
        }),
      ]);
      await evaluateBadges(user.id);
      const todayStudySeconds = await getTodayStudySeconds();
      return ok({
        isChapterTwoTopic: true,
        cleared: false,
        stars: 0,
        score: ch2.score,
        coinsEarned: 0,
        xpEarned: ch2.xpEarned,
        petXpEarned: ch2.petXpEarned,
        totalCoins: user.coins,
        totalXp: xpRes.newXp,
        leveledUp: xpRes.leveledUp,
        newLevel: xpRes.newLevel,
        firstBossCollect: false,
        recordedWords,
        weakWords,
        pet,
        todayStudySeconds,
      });
    }

    const existingCh2 = await prisma.userNodeProgress.findUnique({
      where: { userId_nodeKey_courseCode: { userId: user.id, nodeKey, courseCode } },
    });
    const isFirstClear = !existingCh2 || existingCh2.stars === 0;
    await prisma.userNodeProgress.upsert({
      where: { userId_nodeKey_courseCode: { userId: user.id, nodeKey, courseCode } },
      update: {
        stars: Math.max(existingCh2?.stars ?? 0, ch2.stars),
        bestScore: Math.max(existingCh2?.bestScore ?? 0, ch2.score),
        clearedAt: existingCh2?.clearedAt ?? new Date(),
      },
      create: {
        userId: user.id,
        nodeKey,
        courseCode,
        stars: ch2.stars,
        bestScore: ch2.score,
        clearedAt: new Date(),
      },
    });

    const [xpRes] = await Promise.all([
      awardXp(user.id, ch2.xpEarned),
      awardCoins(user.id, ch2.coinsEarned),
      logStudySession({
        sessionType: "adventure",
        modeTag: "chapter2_topic",
        xpEarned: ch2.xpEarned,
        coinsEarned: ch2.coinsEarned,
        didClear: true,
      }),
    ]);
    const [newStreak, newBadges, latestUser, weakWords, todayStudySeconds] = await Promise.all([
      updateStreak(user.id),
      evaluateBadges(user.id),
      prisma.user.findUnique({ where: { id: user.id }, select: { coins: true } }),
      getUserWeakWords(user.id, weakCourseId, 6),
      getTodayStudySeconds(),
    ]);
    const pet = await gainPetExp(user.id, ch2.petXpEarned, 5);

    return ok({
      isChapterTwoTopic: true,
      cleared: true,
      isFirstClear,
      stars: ch2.stars,
      score: ch2.score,
      coinsEarned: ch2.coinsEarned,
      xpEarned: ch2.xpEarned,
      petXpEarned: ch2.petXpEarned,
      totalCoins: latestUser?.coins ?? user.coins + ch2.coinsEarned,
      totalXp: xpRes.newXp,
      leveledUp: xpRes.leveledUp,
      newLevel: xpRes.newLevel,
      newStreak,
      newBadges,
      firstBossCollect: false,
      newlyCapturedSpirit: null,
      capturedSpirit: null,
      recordedWords,
      weakWords,
      pet,
      todayStudySeconds,
    });
  }

  const stage = findCampaignStage(nodeKey);
  if (!stage) return fail("战役关卡不存在", 404);

  const settlement = computeAuthoritativeBattleSettlement({
    stage,
    cleared,
    clientStars: stars,
    clientScore: score,
    wordResults,
    hearts,
    maxHearts,
    mistakes,
  });

  const recordedWords = await recordAdventureWordResults(user.id, courseCode, wordResults ?? []);

  if (!settlement.cleared) {
    const xpGain = 8;
    const petXpGain = 6;
    const [xpRes, pet, weakWords] = await Promise.all([
      awardXp(user.id, xpGain),
      gainPetExp(user.id, petXpGain, 0),
      getUserWeakWords(user.id, weakCourseId, 6),
      logStudySession({
        sessionType: "adventure",
        modeTag: stage.kind,
        xpEarned: xpGain,
        coinsEarned: 0,
        didClear: false,
      }),
    ]);
    await evaluateBadges(user.id);
    const todayStudySeconds = await getTodayStudySeconds();
    return ok({
      cleared: false,
      stars: 0,
      score: settlement.score,
      coinsEarned: 0,
      xpEarned: xpGain,
      petXpEarned: petXpGain,
      totalCoins: user.coins,
      totalXp: xpRes.newXp,
      leveledUp: xpRes.leveledUp,
      newLevel: xpRes.newLevel,
      firstBossCollect: false,
      recordedWords,
      weakWords,
      pet,
      todayStudySeconds,
    });
  }

  const existingNode = await prisma.userNodeProgress.findUnique({
    where: { userId_nodeKey_courseCode: { userId: user.id, nodeKey, courseCode } },
  });
  const isFirstClear = !existingNode || existingNode.stars === 0;
  const effectiveStars = settlement.stars;
  const effectiveScore = settlement.score;

  await prisma.userNodeProgress.upsert({
    where: { userId_nodeKey_courseCode: { userId: user.id, nodeKey, courseCode } },
    update: {
      stars: Math.max(existingNode?.stars ?? 0, effectiveStars),
      bestScore: Math.max(existingNode?.bestScore ?? 0, effectiveScore),
      clearedAt: existingNode?.clearedAt ?? new Date(),
    },
    create: {
      userId: user.id,
      nodeKey,
      courseCode,
      stars: effectiveStars,
      bestScore: effectiveScore,
      clearedAt: new Date(),
    },
  });

  // BOSS 图鉴名片收录
  let firstBossCollect = false;
  if (stage.kind === "boss" && stage.bossKey && CAMPAIGN_BOSSES[stage.bossKey]) {
    const existingBoss = await prisma.userBossCard.findUnique({
      where: { userId_bossKey: { userId: user.id, bossKey: stage.bossKey } },
    });
    if (!existingBoss) {
      firstBossCollect = true;
      await prisma.userBossCard.create({
        data: {
          userId: user.id,
          bossKey: stage.bossKey,
          defeats: 1,
          bestScore: effectiveScore,
        },
      });
    } else {
      await prisma.userBossCard.update({
        where: { id: existingBoss.id },
        data: {
          defeats: { increment: 1 },
          bestScore: Math.max(existingBoss.bestScore, effectiveScore),
        },
      });
    }
  }

  const coinsEarned = isFirstClear
    ? stage.coinReward + (effectiveStars === 3 ? 10 : 0)
    : Math.max(12, Math.round(stage.coinReward * 0.6));
  const xpEarned = stage.kind === "boss" ? 45 + effectiveStars * 10 : 25 + effectiveStars * 8;
  const petXpEarned = stage.kind === "boss" ? 35 : 20;

  const [xpRes] = await Promise.all([
    awardXp(user.id, xpEarned),
    awardCoins(user.id, coinsEarned),
    logStudySession({
      sessionType: "adventure",
      modeTag: stage.kind,
      xpEarned,
      coinsEarned,
      didClear: true,
    }),
  ]);
  const [newStreak, newBadges, existingPet, latestUser, weakWords, todayStudySeconds] = await Promise.all([
    updateStreak(user.id),
    evaluateBadges(user.id),
    ensurePet(user.id),
    prisma.user.findUnique({ where: { id: user.id }, select: { coins: true } }),
    getUserWeakWords(user.id, weakCourseId, 6),
    getTodayStudySeconds(),
  ]);
  const pet = await gainPetExp(user.id, petXpEarned, 5);

  // 击败敌人后收编为语灵，永久写入图鉴与可出战名册
  let currentUnlocked = parseUnlockedSpecies(existingPet.unlockedSpecies, existingPet.species);
  const capturedDef = capturedSpiritForStage(stage.key) ?? null;
  let newlyCapturedSpirit: {
    key: string;
    name: string;
    emoji: string;
    trait: string;
    desc: string;
    artImage?: string;
  } | null = null;
  if (capturedDef && !currentUnlocked.includes(capturedDef.key)) {
    currentUnlocked = [...currentUnlocked, capturedDef.key];
    await prisma.pet.update({
      where: { id: existingPet.id },
      data: { unlockedSpecies: currentUnlocked },
    });
    newlyCapturedSpirit = {
      key: capturedDef.key,
      name: capturedDef.name,
      emoji: capturedDef.emoji,
      trait: capturedDef.trait,
      desc: capturedDef.desc,
      artImage: capturedDef.artImage,
    };
  }

  return ok({
    cleared: true,
    isFirstClear,
    stars: effectiveStars,
    score: effectiveScore,
    coinsEarned,
    xpEarned,
    petXpEarned,
    totalCoins: latestUser?.coins ?? user.coins + coinsEarned,
    totalXp: xpRes.newXp,
    leveledUp: xpRes.leveledUp,
    newLevel: xpRes.newLevel,
    newStreak,
    newBadges,
    firstBossCollect,
    newlyCapturedSpirit,
    capturedSpirit: capturedDef
      ? {
          key: capturedDef.key,
          name: capturedDef.name,
          emoji: capturedDef.emoji,
          trait: capturedDef.trait,
          desc: capturedDef.desc,
          artImage: capturedDef.artImage,
        }
      : null,
    unlockedSpecies: currentUnlocked,
    recordedWords,
    weakWords,
    pet,
    todayStudySeconds,
  });
}
