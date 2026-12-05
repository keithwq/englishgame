import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok, readJson } from "@/lib/api";
import { ensurePet } from "@/lib/gamification";
import { cosmeticByKey, parseEquippedCosmetics } from "@/game/content/cosmetics";

const schema = z.object({
  cosmeticKey: z.string().min(1),
  equipNow: z.boolean().optional(),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "参数错误");

  const { cosmeticKey, equipNow = true } = parsed.data;
  const item = cosmeticByKey(cosmeticKey);
  if (!item) return fail("装扮不存在", 404);
  if (item.price <= 0) return fail("该装扮不可直购");

  const owned = await prisma.userCosmetic.findUnique({
    where: { userId_cosmeticKey: { userId: user.id, cosmeticKey } },
  });
  if (owned) return fail("你已经拥有这件装扮啦");

  const debited = await prisma.user.updateMany({
    where: { id: user.id, coins: { gte: item.price } },
    data: { coins: { decrement: item.price } },
  });
  if (debited.count === 0) return fail(`金币不足，需要 ${item.price} 金币`);

  await prisma.userCosmetic.create({
    data: { userId: user.id, cosmeticKey },
  });

  const pet = await ensurePet(user.id);
  let equipped = parseEquippedCosmetics(pet.equippedCosmetics);
  if (equipNow) {
    equipped = { ...equipped, [item.slot]: item.key };
    await prisma.pet.update({
      where: { id: pet.id },
      data: { equippedCosmetics: equipped },
    });
  }

  return ok({
    cosmetic: item,
    equipped,
    coins: user.coins - item.price,
  });
}
