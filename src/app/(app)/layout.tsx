import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ensurePet } from "@/lib/gamification";
import AppShellChrome from "@/components/AppShellChrome";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const pet = await ensurePet(user.id);

  return (
    <AppShellChrome
      user={{
        ...user,
        petSpecies: pet.species,
        petName: pet.name,
      }}
    >
      {children}
    </AppShellChrome>
  );
}
