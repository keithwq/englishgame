import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ensureActiveCourse, ensurePet } from "@/lib/gamification";
import { parseEquippedCosmetics } from "@/game/content/cosmetics";
import { adventureMetaFor } from "@/game/placement";
import {
  ADVENTURE_WORLDS,
  BOSS_CATALOG,
  getStoryLinesForCourse,
  resolveAgeTier,
} from "@/game/content/adventure";
import CodexClient, { type CodexBossItem, type CodexWorkItem } from "@/components/codex/CodexClient";

export default async function CodexPage() {
  const user = (await getCurrentUser())!;
  const [pet, { activeCourse, courses }, nodeRows, bossRows] = await Promise.all([
    ensurePet(user.id),
    ensureActiveCourse(user.id),
    prisma.userNodeProgress.findMany({
      where: { userId: user.id, stars: { gt: 0 } },
      select: { nodeKey: true },
    }),
    prisma.userBossCard.findMany({
      where: { userId: user.id },
      select: { bossKey: true, defeats: true },
    }),
  ]);

  const course = activeCourse ?? courses[0];
  const courseCode = course?.code ?? "ket";
  const activeTier = resolveAgeTier(courseCode, user.ageMode);
  const unlockedNodeSet = new Set(nodeRows.map((r) => r.nodeKey));
  const bossByKey = new Map(bossRows.map((b) => [b.bossKey, b.defeats]));

  const works: CodexWorkItem[] = [];
  for (const w of Object.values(ADVENTURE_WORLDS)) {
    for (const n of w.nodes) {
      if (n.kind !== "story") continue;
      works.push({
        nodeKey: n.key,
        worldKey: w.key,
        title: n.title,
        zoneTitle: n.zoneTitle,
        unlocked: unlockedNodeSet.has(n.key),
        lines: getStoryLinesForCourse(n.key, courseCode, pet.name),
      });
    }
  }

  const allNodes = Object.values(ADVENTURE_WORLDS).flatMap((w) => w.nodes);
  const bossCards: CodexBossItem[] = Object.values(BOSS_CATALOG).map((boss) => {
    const matchingNode = allNodes.find((n) => n.bossKey === boss.key);
    const defeats = bossByKey.get(boss.key) ?? 0;
    return {
      boss,
      defeated: defeats > 0,
      defeats,
      replayNodeKey: matchingNode?.key ?? "cp_boss_cat",
    };
  });

  return (
    <CodexClient
      works={works}
      bossCards={bossCards}
      activeTier={activeTier}
      courseBadge={adventureMetaFor(courseCode).badge}
      petSpecies={pet.species}
      petCosmetics={parseEquippedCosmetics(pet.equippedCosmetics)}
    />
  );
}
