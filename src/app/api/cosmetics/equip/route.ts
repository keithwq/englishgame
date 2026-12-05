import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok, readJson } from "@/lib/api";
import { ensurePet } from "@/lib/gamification";
import { cosmeticByKey, parseEquippedCosmetics } from "@/game/content/cosmetics";

const schema = z.object({
  slot: z.enum(["head", "neck", "hand", "aura"]),
  cosmeticKey: z.string().min(1).nullable(),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "参数错误");

  const { slot, cosmeticKey } = parsed.data;
  const pet = await ensurePet(user.id);

  if (cosmeticKey !== null) {
    const item = cosmeticByKey(cosmeticKey);
    if (!item || item.slot !== slot) return fail("装扮与槽位不匹配");
    const owned = await prisma.userCosmetic.findUnique({
      where: { userId_cosmeticKey: { userId: user.id, cosmeticKey } },
    });
    if (!owned) return fail("尚未拥有该装扮", 403);
  }

  const nextEquipped = {
    ...parseEquippedCosmetics(pet.equippedCosmetics),
    [slot]: cosmeticKey,
  };

  await prisma.pet.update({
    where: { id: pet.id },
    data: { equippedCosmetics: nextEquipped },
  });

  return ok({ equipped: nextEquipped });
}
