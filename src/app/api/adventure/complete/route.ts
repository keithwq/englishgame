import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok, readJson } from "@/lib/api";
import { awardCoins, awardXp, evaluateBadges, gainPetExp, updateStreak } from "@/lib/gamification";
import { ADVENTURE_WORLDS, BOSS_CATALOG, findAdventureNode } from "@/game/content/adventure";

const schema = z.object({
  nodeKey: z.string().min(1),
  courseCode: z.string().min(1),
  score: z.number().int().min(0).max(100),
  stars: z.number().int().min(0).max(3),
  cleared: z.boolean(),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "参数错误");

  const { nodeKey, courseCode, score, stars, cleared } = parsed.data;
  const node = findAdventureNode(nodeKey);
  if (!node) return fail("冒险节点不存在", 404);

  if (!cleared) {
    const xpGain = 8;
    const [xpRes, pet] = await Promise.all([
      awardXp(user.id, xpGain),
      gainPetExp(user.id, 6, 0),
    ]);
    return ok({
      cleared: false,
      coinsEarned: 0,
      xpEarned: xpGain,
      totalCoins: user.coins,
      leveledUp: xpRes.leveledUp,
      newLevel: xpRes.newLevel,
      firstBossCollect: false,
      newlyUnlockedWorks: 0,
      pet,
    });
  }

  const existingNode = await prisma.userNodeProgress.findUnique({
    where: { userId_nodeKey_courseCode: { userId: user.id, nodeKey, courseCode } },
  });
  const isFirstClear = !existingNode || existingNode.stars === 0;
  const effectiveStars = Math.max(1, Math.min(3, stars));

  await prisma.userNodeProgress.upsert({
    where: { userId_nodeKey_courseCode: { userId: user.id, nodeKey, courseCode } },
    update: {
      stars: Math.max(existingNode?.stars ?? 0, effectiveStars),
      bestScore: Math.max(existingNode?.bestScore ?? 0, score),
      clearedAt: existingNode?.clearedAt ?? new Date(),
    },
    create: {
      userId: user.id,
      nodeKey,
      courseCode,
      stars: effectiveStars,
      bestScore: score,
      clearedAt: new Date(),
    },
  });

  // 区域 BOSS 通关（含踢馆）：解锁本区所有未通关故事节点入图鉴
  let newlyUnlockedWorks = 0;
  if (node.zoneBoss) {
    const world = ADVENTURE_WORLDS[node.worldKey];
    const zoneStories = world.nodes.filter(
      (n) => n.zoneIndex === node.zoneIndex && n.kind === "story",
    );
    for (const st of zoneStories) {
      const prev = await prisma.userNodeProgress.findUnique({
        where: { userId_nodeKey_courseCode: { userId: user.id, nodeKey: st.key, courseCode } },
      });
      if (!prev) {
        await prisma.userNodeProgress.create({
          data: {
            userId: user.id,
            nodeKey: st.key,
            courseCode,
            stars: 2,
            bestScore: 80,
            clearedAt: new Date(),
          },
        });
        newlyUnlockedWorks += 1;
      }
    }
  }

  // BOSS 图鉴名片收录
  let firstBossCollect = false;
  if (node.kind === "boss" && node.bossKey && BOSS_CATALOG[node.bossKey]) {
    const existingBoss = await prisma.userBossCard.findUnique({
      where: { userId_bossKey: { userId: user.id, bossKey: node.bossKey } },
    });
    if (!existingBoss) {
      firstBossCollect = true;
      await prisma.userBossCard.create({
        data: {
          userId: user.id,
          bossKey: node.bossKey,
          defeats: 1,
          bestScore: score,
        },
      });
    } else {
      await prisma.userBossCard.update({
        where: { id: existingBoss.id },
        data: {
          defeats: { increment: 1 },
          bestScore: Math.max(existingBoss.bestScore, score),
        },
      });
    }
  }

  const coinsEarned = isFirstClear
    ? node.coinReward + (effectiveStars === 3 ? 10 : 0)
    : Math.max(12, Math.round(node.coinReward * 0.6));
  const xpEarned = node.kind === "boss" ? 45 + effectiveStars * 10 : 25 + effectiveStars * 8;
  const petXpEarned = node.kind === "boss" ? 35 : 20;

  const [xpRes] = await Promise.all([
    awardXp(user.id, xpEarned),
    awardCoins(user.id, coinsEarned),
  ]);
  const [newStreak, newBadges, pet, latestUser] = await Promise.all([
    updateStreak(user.id),
    evaluateBadges(user.id),
    gainPetExp(user.id, petXpEarned, 5),
    prisma.user.findUnique({ where: { id: user.id }, select: { coins: true } }),
  ]);

  return ok({
    cleared: true,
    isFirstClear,
    stars: effectiveStars,
    coinsEarned,
    xpEarned,
    totalCoins: latestUser?.coins ?? user.coins + coinsEarned,
    leveledUp: xpRes.leveledUp,
    newLevel: xpRes.newLevel,
    newStreak,
    newBadges,
    firstBossCollect,
    newlyUnlockedWorks,
    pet,
  });
}
