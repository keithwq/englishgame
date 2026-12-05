import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok, readJson } from "@/lib/api";
import { ensureStarterCosmetics } from "@/lib/gamification";
import { BLIND_BOX_POOLS, rollBlindBox } from "@/game/content/cosmetics";

const schema = z.object({
  poolKey: z.enum(["adventure", "starlight"]),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "盲盒类型错误");

  const { poolKey } = parsed.data;
  const pool = BLIND_BOX_POOLS[poolKey];

  const debited = await prisma.user.updateMany({
    where: { id: user.id, coins: { gte: pool.cost } },
    data: { coins: { decrement: pool.cost } },
  });
  if (debited.count === 0) {
    return fail(`金币不足，开启「${pool.name}」需要 ${pool.cost} 金币`);
  }

  await ensureStarterCosmetics(user.id);
  const ownedRows = await prisma.userCosmetic.findMany({
    where: { userId: user.id },
    select: { cosmeticKey: true },
  });
  const ownedKeys = ownedRows.map((r) => r.cosmeticKey);

  const roll = rollBlindBox({
    poolKey,
    ownedKeys,
    pityCount: user.blindBoxPity,
  });

  if (roll.isDuplicate) {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        coins: { increment: roll.refundCoins },
        blindBoxPity: roll.nextPityCount,
      },
    });
  } else {
    await prisma.$transaction([
      prisma.userCosmetic.upsert({
        where: { userId_cosmeticKey: { userId: user.id, cosmeticKey: roll.item.key } },
        update: {},
        create: { userId: user.id, cosmeticKey: roll.item.key },
      }),
      prisma.user.update({
        where: { id: user.id },
        data: { blindBoxPity: roll.nextPityCount },
      }),
    ]);
  }

  const latestUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { coins: true, blindBoxPity: true },
  });

  return ok({
    item: roll.item,
    isDuplicate: roll.isDuplicate,
    refundCoins: roll.refundCoins,
    pityTriggered: roll.pityTriggered,
    blindBoxPity: latestUser?.blindBoxPity ?? roll.nextPityCount,
    pityThreshold: pool.pityThreshold,
    coins: latestUser?.coins ?? user.coins - pool.cost + roll.refundCoins,
  });
}
