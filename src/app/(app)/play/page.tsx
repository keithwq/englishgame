import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ensureActiveCourse, ensurePet } from "@/lib/gamification";
import { parseEquippedCosmetics, parseUnlockedSpecies } from "@/game/content/cosmetics";
import {
  computeCampaignProgress,
  findCampaignStage,
  resolveAgeTier,
} from "@/game/campaign";
import { resolveStoryStage } from "@/game/phaserData";
import { getUserWeakWords } from "@/lib/weak-words";
import PhaserGameLoader from "@/components/phaser/PhaserGameLoader";

export default async function PlayGamePage({
  searchParams,
}: {
  searchParams: Promise<{ enter?: string; stage?: string }>;
}) {
  const user = (await getCurrentUser())!;
  if (user.onboardingVersion < 2) {
    redirect("/onboarding");
  }

  const [{ enter, stage }, pet, { activeCourse, courses, unlockedIds }, ownedCosmetics, clearedNodes] =
    await Promise.all([
      searchParams,
      ensurePet(user.id),
      ensureActiveCourse(user.id),
      prisma.userCosmetic.findMany({
        where: { userId: user.id },
        select: { cosmeticKey: true },
      }),
      prisma.userNodeProgress.findMany({
        where: {
          userId: user.id,
          stars: { gt: 0 },
        },
        select: { nodeKey: true, stars: true },
      }),
    ]);

  const course = activeCourse ?? courses[0];
  const courseCode = course?.code ?? "ket";
  const initialWeakWords = course ? await getUserWeakWords(user.id, course.id, 6) : [];
  const switchableCourses = courses.map((c) => ({
    id: c.id,
    code: c.code,
    title: c.title,
    unlocked: unlockedIds.has(c.id),
  }));

  const initialClearedStars: Record<string, number> = {};
  for (const row of clearedNodes) {
    initialClearedStars[row.nodeKey] = Math.max(initialClearedStars[row.nodeKey] ?? 0, row.stars);
  }

  const ageTier = resolveAgeTier(courseCode, user.ageMode);
  const campaign = computeCampaignProgress(ageTier, initialClearedStars);
  const initialStoryStage = resolveStoryStage(Object.keys(initialClearedStars));

  let initialSceneMode: "world" | "bee" | "nag" = "world";
  let initialStageId = campaign.currentStage?.key ?? "ch1_bee_meadow";

  if (stage) {
    const requested = findCampaignStage(stage);
    const inTier = campaign.stages.find((s) => s.stage.key === stage);
    if (requested && inTier?.unlocked) {
      initialStageId = requested.key;
      initialSceneMode = requested.kind === "boss" ? "nag" : "bee";
    }
  } else if (enter === "revenge") {
    initialSceneMode = "nag";
    initialStageId = "ch1_nag_bridge";
  }

  const enterMode: "title" | "play" | "new_chapter" =
    enter === "new_chapter" && initialSceneMode === "world"
      ? "new_chapter"
      : enter === "play" ||
          initialSceneMode !== "world" ||
          Object.keys(initialClearedStars).length === 0
        ? "play"
        : "title";
  const startDirectly = enterMode !== "title";
  const isGuest = user.email.endsWith("@guest.lexipet.local");

  return (
    <PhaserGameLoader
      courseId={course?.id ?? ""}
      courseCode={courseCode}
      switchableCourses={switchableCourses}
      userName={user.name}
      petName={pet.name}
      petLevel={pet.level}
      initialCoins={user.coins}
      initialStarlight={user.xp}
      initialPity={user.blindBoxPity}
      initialEquipped={parseEquippedCosmetics(pet.equippedCosmetics)}
      initialOwnedCosmetics={ownedCosmetics.map((c) => c.cosmeticKey)}
      isVip={user.membershipTier === "vip"}
      initialStoryStage={initialStoryStage}
      ageMode={user.ageMode ?? "auto"}
      initialPetSpecies={pet.species}
      initialUnlockedSpecies={parseUnlockedSpecies(pet.unlockedSpecies, pet.species)}
      startDirectly={startDirectly}
      enterMode={enterMode}
      isGuest={isGuest}
      initialWeakWords={initialWeakWords}
      initialSceneMode={initialSceneMode}
      initialStageId={initialStageId}
      initialClearedStars={initialClearedStars}
    />
  );
}
