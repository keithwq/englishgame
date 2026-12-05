import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ensurePet, petExpForLevel } from "@/lib/gamification";
import { petBattleKit } from "@/lib/battle";
import { parseEquippedCosmetics, parseUnlockedSpecies } from "@/game/content/cosmetics";
import PetWardrobeClient from "@/components/pet/PetWardrobeClient";

export default async function PetPage() {
  const user = (await getCurrentUser())!;
  const [pet, ownedRows] = await Promise.all([
    ensurePet(user.id),
    prisma.userCosmetic.findMany({
      where: { userId: user.id },
      select: { cosmeticKey: true },
    }),
  ]);

  const kit = petBattleKit(pet);
  const expNeed = petExpForLevel(pet.level);
  const unlockedSpecies = parseUnlockedSpecies(pet.unlockedSpecies, pet.species);
  const equipped = parseEquippedCosmetics(pet.equippedCosmetics);
  const ownedCosmetics = ownedRows.map((r) => r.cosmeticKey);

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
      isVip={user.membershipTier === "vip"}
      skills={kit.skills}
    />
  );
}
