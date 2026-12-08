import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ensurePet } from "@/lib/gamification";
import OnboardingFlow from "@/components/onboarding/OnboardingFlow";

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const [{ mode }, pet, courses] = await Promise.all([
    searchParams,
    ensurePet(user.id),
    prisma.course.findMany({
      orderBy: { sortOrder: "asc" },
      select: { id: true, code: true, title: true, description: true },
    }),
  ]);

  if (user.onboardingVersion >= 2 && mode !== "placement" && mode !== "new_game") {
    redirect("/play");
  }

  return (
    <OnboardingFlow
      courses={courses}
      initialSpecies={pet.species}
      initialPetName={pet.name}
      initialPlayerName={user.name}
      initialMode={mode === "placement" ? "placement" : "full"}
    />
  );
}
