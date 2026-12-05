import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ensureActiveCourse, ensurePet } from "@/lib/gamification";
import { parseEquippedCosmetics } from "@/game/content/cosmetics";
import { adventureMetaFor } from "@/game/placement";
import {
  BOSS_CATALOG,
  findAdventureNode,
  getBossQuestionsForCourse,
  getStoryLinesForCourse,
} from "@/game/content/adventure";
import StoryPlayClient from "@/components/play/StoryPlayClient";
import BossDungeonClient from "@/components/play/BossDungeonClient";

export default async function PlayNodePage({
  params,
}: {
  params: Promise<{ nodeKey: string }>;
}) {
  const { nodeKey } = await params;
  const node = findAdventureNode(nodeKey);
  if (!node) notFound();

  const user = (await getCurrentUser())!;
  const [pet, { activeCourse, courses }] = await Promise.all([
    ensurePet(user.id),
    ensureActiveCourse(user.id),
  ]);

  const course = activeCourse ?? courses[0];
  const courseCode = course?.code ?? "ket";
  const courseBadge = adventureMetaFor(courseCode).badge;
  const cosmetics = parseEquippedCosmetics(pet.equippedCosmetics);

  if (node.kind === "boss" && node.bossKey && BOSS_CATALOG[node.bossKey]) {
    const boss = BOSS_CATALOG[node.bossKey];
    const questions = getBossQuestionsForCourse(node.bossKey, courseCode);
    return (
      <BossDungeonClient
        node={node}
        boss={boss}
        courseCode={courseCode}
        courseBadge={courseBadge}
        petSpecies={pet.species}
        petName={pet.name}
        petCosmetics={cosmetics}
        questions={questions}
      />
    );
  }

  const lines = getStoryLinesForCourse(node.key, courseCode, pet.name);
  return (
    <StoryPlayClient
      node={node}
      courseCode={courseCode}
      courseBadge={courseBadge}
      petSpecies={pet.species}
      petName={pet.name}
      petCosmetics={cosmetics}
      lines={lines}
    />
  );
}
