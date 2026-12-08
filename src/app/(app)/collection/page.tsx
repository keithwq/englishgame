import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ensureActiveCourse, ensurePet } from "@/lib/gamification";
import { parseEquippedCosmetics, parseUnlockedSpecies } from "@/game/content/cosmetics";
import { adventureMetaFor } from "@/game/placement";
import {
  CAMPAIGN_BOSSES,
  CAMPAIGN_STAGES,
  getClearedStarsForCourse,
  getStageStoryLines,
  resolveAgeTier,
} from "@/game/campaign";
import CodexClient, { type CodexBossItem, type CodexWorkItem } from "@/components/codex/CodexClient";

export default async function CollectionPage({
  searchParams,
}: {
  searchParams: Promise<{ open?: string; tab?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const [{ open, tab }, pet, { activeCourse, courses }, nodeRows, bossRows] = await Promise.all([
    searchParams,
    ensurePet(user.id),
    ensureActiveCourse(user.id),
    prisma.userNodeProgress.findMany({
      where: { userId: user.id, stars: { gt: 0 } },
      select: { nodeKey: true, courseCode: true, stars: true },
    }),
    prisma.userBossCard.findMany({
      where: { userId: user.id },
      select: { bossKey: true, defeats: true },
    }),
  ]);

  const course = activeCourse ?? courses[0];
  const courseCode = course?.code ?? "ket";
  const activeTier = resolveAgeTier(courseCode, user.ageMode);
  const currentCourseCleared = getClearedStarsForCourse(nodeRows, courseCode);
  const unlockedNodeSet = new Set(Object.keys(currentCourseCleared));
  const otherCourseUnlockedSet = new Set(
    nodeRows.filter((r) => r.courseCode !== courseCode).map((r) => r.nodeKey),
  );
  const bossByKey = new Map(bossRows.map((b) => [b.bossKey, b.defeats]));

  const works: CodexWorkItem[] = CAMPAIGN_STAGES.filter(
    (s) => s.kind === "story" || s.kind === "rebuttal",
  ).map((st) => {
    const unlocked = unlockedNodeSet.has(st.key);
    return {
      nodeKey: st.key,
      ageTiers: st.ageTiers,
      exclusivityTag: st.exclusivityTag,
      title: st.title,
      chapterTag: st.chapterTag,
      unlocked,
      unlockedInOtherCourse: !unlocked && otherCourseUnlockedSet.has(st.key),
      lines: getStageStoryLines(st.key, courseCode, pet.name),
    };
  });

  const bossCards: CodexBossItem[] = Object.values(CAMPAIGN_BOSSES).map((boss) => {
    const defeats = bossByKey.get(boss.key) ?? 0;
    return {
      boss,
      defeated: defeats > 0,
      defeats,
    };
  });

  const unlockedSpecies = parseUnlockedSpecies(pet.unlockedSpecies, pet.species);
  const resolvedTab = open
    ? "works"
    : tab === "bosses"
      ? "bosses"
      : tab === "works"
        ? "works"
        : "spirits";

  return (
    <CodexClient
      works={works}
      bossCards={bossCards}
      activeTier={activeTier}
      courseBadge={adventureMetaFor(courseCode).badge}
      petSpecies={pet.species}
      unlockedSpecies={unlockedSpecies}
      petCosmetics={parseEquippedCosmetics(pet.equippedCosmetics)}
      initialOpenNodeKey={open}
      initialTab={resolvedTab}
    />
  );
}
