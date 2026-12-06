import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok, readJson } from "@/lib/api";
import { ensurePet } from "@/lib/gamification";
import {
  ENGLISH_PET_NAME_ERROR,
  isValidEnglishPetName,
  normalizeEnglishPetName,
} from "@/lib/petName";

const schema = z.object({
  petName: z.string(),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail(ENGLISH_PET_NAME_ERROR, 400);

  if (!isValidEnglishPetName(parsed.data.petName)) {
    return fail(ENGLISH_PET_NAME_ERROR, 400);
  }

  const normalized = normalizeEnglishPetName(parsed.data.petName);
  const pet = await ensurePet(user.id);
  await prisma.pet.update({
    where: { id: pet.id },
    data: { name: normalized },
  });

  return ok({ petName: normalized });
}
