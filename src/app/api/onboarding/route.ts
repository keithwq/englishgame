import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok, readJson } from "@/lib/api";
import { ensurePet, ensureStarterCosmetics } from "@/lib/gamification";
import {
  DEFAULT_EQUIPPED_COSMETICS,
  STARTER_SPECIES_KEYS,
  parseUnlockedSpecies,
  petSpeciesDef,
} from "@/game/content/cosmetics";
import {
  ENGLISH_PET_NAME_ERROR,
  defaultEnglishPetName,
  isValidEnglishPetName,
  normalizeEnglishPetName,
} from "@/lib/petName";

const schema = z.object({
  species: z.enum(["fox", "dragon", "cat"]).optional(),
  petName: z.string().trim().min(1).max(16).optional(),
  playerName: z.string().trim().min(1).max(16).optional(),
  ageMode: z.enum(["auto", "fairytale", "campus", "youth", "global"]).optional(),
  courseCode: z.string().min(1),
  equippedHead: z.string().nullable().optional(),
  equippedAura: z.string().nullable().optional(),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);

  const body = await readJson<z.infer<typeof schema>>(req);
  if (!body) return fail("请求体无效");
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "参数错误");

  const { species, petName, playerName, ageMode, courseCode, equippedHead, equippedAura } = parsed.data;
  const course = await prisma.course.findFirst({ where: { code: courseCode } });
  if (!course) return fail("所选教材课程不存在", 404);

  const pet = await ensurePet(user.id, species ?? "fox");
  await ensureStarterCosmetics(user.id);

  const chosenSpecies = species && STARTER_SPECIES_KEYS.includes(species) ? species : pet.species;
  const def = petSpeciesDef(chosenSpecies);

  let resolvedPetName: string;
  if (petName !== undefined) {
    if (!isValidEnglishPetName(petName)) {
      return fail(ENGLISH_PET_NAME_ERROR, 400);
    }
    resolvedPetName = normalizeEnglishPetName(petName);
  } else if (isValidEnglishPetName(pet.name)) {
    resolvedPetName = normalizeEnglishPetName(pet.name);
  } else {
    resolvedPetName = defaultEnglishPetName(chosenSpecies);
  }

  const nextCosmetics = {
    ...DEFAULT_EQUIPPED_COSMETICS,
    ...(equippedHead !== undefined && equippedHead !== null ? { head: equippedHead } : {}),
    ...(equippedAura !== undefined && equippedAura !== null ? { aura: equippedAura } : {}),
  };

  // 首次引导时允许绑定初始 3 选 1 语灵；若已拥有多只则合并解锁列表
  const existingUnlocked = parseUnlockedSpecies(pet.unlockedSpecies, pet.species);
  const nextUnlocked = user.onboardingDone
    ? Array.from(new Set([...existingUnlocked, chosenSpecies]))
    : [chosenSpecies];

  await prisma.$transaction([
    prisma.pet.update({
      where: { id: pet.id },
      data: {
        species: chosenSpecies,
        name: resolvedPetName,
        unlockedSpecies: nextUnlocked,
        equippedCosmetics: nextCosmetics,
      },
    }),
    prisma.user.update({
      where: { id: user.id },
      data: {
        ...(playerName ? { name: playerName } : {}),
        activeCourseId: course.id,
        onboardingDone: true,
        onboardingVersion: 2,
        ageMode: ageMode ?? "auto",
        avatar: def.emoji,
      },
    }),
    prisma.userCourseUnlock.upsert({
      where: { userId_courseId: { userId: user.id, courseId: course.id } },
      update: {},
      create: { userId: user.id, courseId: course.id, source: "initial" },
    }),
  ]);

  return ok({ activeCourseId: course.id, courseCode: course.code, species: chosenSpecies });
}
