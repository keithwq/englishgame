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
  const isPlayRoute = pathname === "/play" || pathname.endsWith("/play");
  const isFullScreen =
    isPlayRoute ||
    pathname === "/onboarding" ||
    pathname.endsWith("/onboarding");

  if (isFullScreen) {
    return (
      <div
        data-play-fullscreen={isPlayRoute ? "true" : undefined}
        className={`flex min-h-dvh flex-col bg-[#14102d] text-white ${
          isPlayRoute ? "lg:fixed lg:inset-0 lg:z-20 lg:h-dvh lg:w-screen" : ""
        }`}
      >
        <main
          className={`mx-auto flex w-full flex-1 flex-col ${
            isPlayRoute ? "max-w-md lg:max-w-none" : "max-w-md"
          }`}
        >
          {children}
        </main>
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
