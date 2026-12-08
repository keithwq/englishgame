import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ensurePet, petExpForLevel } from "@/lib/gamification";
import { parseEquippedCosmetics, parseUnlockedSpecies } from "@/game/content/cosmetics";
import { getPetPassive } from "@/game/phaserData";
import PetWardrobeClient from "@/components/pet/PetWardrobeClient";

export default async function PetPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const [pet, ownedRows] = await Promise.all([
    ensurePet(user.id),
    prisma.userCosmetic.findMany({
      where: { userId: user.id },
      select: { cosmeticKey: true },
    }),
  ]);

  const passive = getPetPassive(pet.species);
  const expNeed = petExpForLevel(pet.level);
  const unlockedSpecies = parseUnlockedSpecies(pet.unlockedSpecies, pet.species);
  const equipped = parseEquippedCosmetics(pet.equippedCosmetics);
  const ownedCosmetics = ownedRows.map((r) => r.cosmeticKey);

  const skills: { key: string; name: string; desc: string; icon: string }[] = [
    { key: "passive", name: "种族天赋", desc: passive.label, icon: "✨" },
    {
      key: "hints",
      name: "洞察提示",
      desc: `每次遭遇可用 ${1 + passive.extraHints} 次提示`,
      icon: "💡",
    },
    {
      key: "shield",
      name: "开局护盾",
      desc: passive.startShield > 0 ? `开局自带 ${passive.startShield} 层星光护盾` : "护盾型语灵专属（如星鳞萌龙、严师书灵、云朵独角兽等）",
      icon: "🛡️",
    },
    {
      key: "speed",
      name: "节奏掌控",
      desc: passive.chargeSpeedMult < 1 ? `敌方蓄力减速 ${Math.round((1 - passive.chargeSpeedMult) * 100)}%` : `心情 ${pet.mood}/100 · 出战陪伴`,
      icon: "⚡",
    },
  ];

  return (
    <PetWardrobeClient
      initialSpecies={pet.species}
      petName={pet.name}
      petLevel={pet.level}
      petExp={pet.exp}
      expNeed={expNeed}
      petMood={pet.mood}
      initialUnlockedSpecies={unlockedSpecies}
      initialEquipped={equipped}
      initialOwnedCosmetics={ownedCosmetics}
      initialCoins={user.coins}
      initialPity={user.blindBoxPity}
      isVip={user.isVip}
      skills={skills}
    />
  );
}
