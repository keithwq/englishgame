import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ensureActiveCourse, ensurePet } from "@/lib/gamification";
import { parseEquippedCosmetics, parseUnlockedSpecies } from "@/game/content/cosmetics";
import {
  AGE_TIER_META,
  computeCampaignProgress,
  findCampaignStage,
  groupClearedStarsByCourse,
  resolveAgeTier,
} from "@/game/campaign";
import { resolveStoryStage } from "@/game/phaserData";
import { computeSessionDurationSec } from "@/lib/studyReport";
import { getUserWeakWords } from "@/lib/weak-words";
import PhaserGameLoader from "@/components/phaser/PhaserGameLoader";

export default async function PlayGamePage({
  searchParams,
}: {
  searchParams: Promise<{ enter?: string; stage?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.onboardingVersion < 2) {
    redirect("/onboarding");
  }

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [
    { enter, stage },
    pet,
    { activeCourse, courses, unlockedIds },
    ownedCosmetics,
    clearedNodes,
    todayTrialCount,
    todaySessions,
  ] = await Promise.all([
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
        select: { nodeKey: true, courseCode: true, stars: true },
      }),
      prisma.studySession.count({
        where: {
          userId: user.id,
          type: "daily_trial",
          endedAt: { gte: todayStart },
        },
      }),
      prisma.studySession.findMany({
        where: {
          userId: user.id,
          startedAt: { gte: todayStart },
          endedAt: { not: null },
        },
        select: { startedAt: true, endedAt: true },
      }),
    ]);

  const initialTodayStudySeconds = todaySessions.reduce(
    (sum, s) => sum + computeSessionDurationSec(s.startedAt, s.endedAt),
    0,
  );

  const course = activeCourse ?? courses[0];
  const courseCode = course?.code ?? "ket";
  const initialWeakWords = course ? await getUserWeakWords(user.id, course.id, 6) : [];
  const switchableCourses = courses.map((c) => ({
    id: c.id,
    code: c.code,
    title: c.title,
    unlocked: unlockedIds.has(c.id),
  }));

  const clearedStarsByCourse = groupClearedStarsByCourse(clearedNodes);
  const initialClearedStars = clearedStarsByCourse[courseCode] ?? {};

  const ageTier = resolveAgeTier(courseCode, user.ageMode);
  const tierMeta = AGE_TIER_META[ageTier];
  const campaign = computeCampaignProgress(ageTier, initialClearedStars);
  const initialStoryStage = resolveStoryStage(Object.keys(initialClearedStars), ageTier);

  let initialSceneMode: "world" | "bee" | "nag" | "rebuttal" = "world";
  let initialStageId = campaign.currentStage?.key ?? tierMeta.firstStageKey;

  if (stage) {
    const requested = findCampaignStage(stage);
    const inTier = campaign.stages.find((s) => s.stage.key === stage);
    if (requested && inTier?.unlocked) {
      initialStageId = requested.key;
      initialSceneMode =
        requested.kind === "boss"
          ? "nag"
          : requested.kind === "rebuttal"
            ? "rebuttal"
            : "bee";
    }
  } else if (enter === "revenge") {
    initialSceneMode = "nag";
    initialStageId = tierMeta.bossStageKey;
  }

  const enterMode: "title" | "play" | "new_chapter" =
    enter === "new_chapter" && initialSceneMode === "world"
      ? "new_chapter"
      : enter === "play" ||
          enter === "trial" ||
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
      courseTitle={course?.title ?? ""}
      initialTodayTrialCount={todayTrialCount}
      initialTodayStudySeconds={initialTodayStudySeconds}
      switchableCourses={switchableCourses}
      userName={user.name}
      petName={pet.name}
      petLevel={pet.level}
      initialCoins={user.coins}
      initialStarlight={user.xp}
      initialPity={user.blindBoxPity}
      initialEquipped={parseEquippedCosmetics(pet.equippedCosmetics)}
      initialOwnedCosmetics={ownedCosmetics.map((c) => c.cosmeticKey)}
      isVip={user.isVip}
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
      clearedStarsByCourse={clearedStarsByCourse}
      initialRevengeMode={enter === "revenge"}
      initialStartTrial={enter === "trial"}
    />
  );
}
