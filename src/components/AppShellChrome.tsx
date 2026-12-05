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
    pathname === "/camp" ||
    pathname.startsWith("/battle/") ||
    pathname.startsWith("/play/") ||
    pathname === "/onboarding";

  if (isFullScreen) {
    return (
      <div className="flex min-h-dvh flex-col bg-[#14102d] text-white">
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col">{children}</main>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-[#e8f6ff] via-[#fffdf7] to-[#fff3dc] text-slate-800">
      <TopBar user={user} theme="light" />
      <main className="mx-auto w-full max-w-md flex-1 px-4 pb-28 pt-3">{children}</main>
      <BottomNav />
    </div>
  );
}
