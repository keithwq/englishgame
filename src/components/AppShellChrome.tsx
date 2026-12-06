"use client";

import { usePathname } from "next/navigation";
import TopBar, { type TopUser } from "./TopBar";
import BottomNav from "./BottomNav";

export default function AppShellChrome({
  user,
  children,
}: {
  user: TopUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isFullScreen =
    pathname === "/play" ||
    pathname === "/onboarding";

  if (isFullScreen) {
    return (
      <div className="flex min-h-dvh flex-col bg-[#14102d] text-white">
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col">{children}</main>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-[#14102d] via-[#19143c] to-[#0e0b22] text-white">
      <TopBar user={user} />
      <main className="mx-auto w-full max-w-md flex-1 px-4 pb-28 pt-3">{children}</main>
      <BottomNav />
    </div>
  );
}
