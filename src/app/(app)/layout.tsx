import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import AppShellChrome from "@/components/AppShellChrome";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return <AppShellChrome user={user}>{children}</AppShellChrome>;
}
