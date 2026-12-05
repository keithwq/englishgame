import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ensureActiveCourse, ensurePet } from "@/lib/gamification";
import { parseEquippedCosmetics, parseUnlockedSpecies } from "@/game/content/cosmetics";
import { resolveStoryStage } from "@/game/phaserData";
import PhaserGameLoader from "@/components/phaser/PhaserGameLoader";

export default async function CampGamePage() {
  const user = (await getCurrentUser())!;
  if (user.onboardingVersion < 2) {
    redirect("/onboarding");
  }

  const [pet, { activeCourse, courses, unlockedIds }, ownedCosmetics, clearedNodes] = await Promise.all([
    ensurePet(user.id),
    ensureActiveCourse(user.id),
    prisma.userCosmetic.findMany({
      where: { userId: user.id },
      select: { cosmeticKey: true },
    }),
    prisma.userNodeProgress.findMany({
      where: {
        userId: user.id,
        nodeKey: { in: ["ft_bee_story", "cp_boss_teacher"] },
        clearedAt: { not: null },
      },
      select: { nodeKey: true },
    }),
  ]);

  const course = activeCourse ?? courses[0];
  const switchableCourses = courses.map((c) => ({
    id: c.id,
    code: c.code,
    title: c.title,
    unlocked: unlockedIds.has(c.id),
  }));
  const initialStoryStage = resolveStoryStage(clearedNodes.map((n) => n.nodeKey));

  return (
    <PhaserGameLoader
      courseId={course?.id ?? ""}
      courseCode={course?.code ?? "ket"}
      switchableCourses={switchableCourses}
      petName={pet.name}
      petLevel={pet.level}
      initialCoins={user.coins}
      initialPity={user.blindBoxPity}
      initialEquipped={parseEquippedCosmetics(pet.equippedCosmetics)}
      initialOwnedCosmetics={ownedCosmetics.map((c) => c.cosmeticKey)}
      isVip={user.membershipTier === "vip"}
      initialStoryStage={initialStoryStage}
      ageMode={user.ageMode ?? "campus"}
      initialPetSpecies={pet.species}
      initialUnlockedSpecies={parseUnlockedSpecies(pet.unlockedSpecies, pet.species)}
    />
  );
}
