import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok, readJson } from "@/lib/api";
import { ensurePet } from "@/lib/gamification";
import { parseUnlockedSpecies, petSpeciesDef } from "@/game/content/cosmetics";

const schema = z.object({
  species: z.enum(["fox", "dragon", "cat", "owl", "unicorn", "celestial"]),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "语灵参数错误");

  const { species } = parsed.data;
  const def = petSpeciesDef(species);
  const pet = await ensurePet(user.id);
  const unlocked = parseUnlockedSpecies(pet.unlockedSpecies, pet.species);
  const alreadyOwned = unlocked.includes(species);

  if (def.tier === "vip" && user.membershipTier !== "vip" && !alreadyOwned) {
    return fail("该稀有语灵仅限 VIP 会员解锁", 403);
  }

  let nextCoins = user.coins;
  if (!alreadyOwned && def.tier === "starter") {
    const cost = def.unlockCoins;
    const debited = await prisma.user.updateMany({
      where: { id: user.id, coins: { gte: cost } },
      data: { coins: { decrement: cost } },
    });
    if (debited.count === 0) {
      return fail(`金币不足，解锁「${def.name}」需要 ${cost} 金币`, 400);
    }
    nextCoins -= cost;
  }

  const nextUnlocked = alreadyOwned ? unlocked : [...unlocked, species];
  await prisma.$transaction([
    prisma.pet.update({
      where: { id: pet.id },
      data: { species, unlockedSpecies: nextUnlocked },
    }),
    prisma.user.update({
      where: { id: user.id },
      data: { avatar: def.emoji },
    }),
  ]);

  return ok({ species, unlockedSpecies: nextUnlocked, coins: nextCoins });
}
