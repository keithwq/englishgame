import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import TopBar from "@/components/TopBar";
import BottomNav from "@/components/BottomNav";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="flex min-h-screen flex-col">
      <TopBar user={user} />
      <main className="mx-auto w-full max-w-md flex-1 px-4 pb-28 pt-3">{children}</main>
      <BottomNav />
    </div>
  );
}
