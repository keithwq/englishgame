"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavIcon } from "./game/GameIcons";

const TABS = [
  { href: "/play", tab: "play" as const, label: "冒险" },
  { href: "/collection", tab: "codex" as const, label: "图鉴" },
  { href: "/pet", tab: "pet" as const, label: "语灵" },
  { href: "/profile", tab: "profile" as const, label: "我的" },
];

export default function BottomNav({ floating = false }: { floating?: boolean }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="主导航"
      className={
        floating
          ? "fixed inset-x-0 bottom-3 z-30 px-4"
          : "fixed inset-x-0 bottom-0 z-30 border-t-2 border-[#EEDAC0] bg-[#FFFBF2]/95 shadow-[0_-8px_24px_rgba(20,16,45,0.25)] backdrop-blur-md sm:bottom-3 sm:left-1/2 sm:right-auto sm:w-[calc(100%-2rem)] sm:max-w-[28rem] sm:-translate-x-1/2 sm:rounded-3xl sm:border-2 sm:px-2 sm:py-1 sm:shadow-[0_12px_32px_rgba(20,16,45,0.32)]"
      }
    >
      <div
        className={`mx-auto flex max-w-md items-stretch ${
          floating
            ? "rounded-3xl border-2 border-[#EEDAC0] bg-[#FFFBF2]/95 px-2 py-1 shadow-[0_12px_32px_rgba(20,16,45,0.32)] backdrop-blur-md"
            : "pb-safe sm:pb-0"
        }`}
      >
        {TABS.map((t) => {
          const active = pathname === t.href || pathname.startsWith(t.href + "/");
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] transition ${
                active ? "text-[#D96B0E]" : "text-[#8C7768] hover:text-[#2C221E]"
              }`}
            >
              <span
                className={`grid h-7 w-10 place-items-center rounded-full transition ${
                  active ? "scale-105 bg-[#FFF0D1] text-[#D96B0E] ring-1 ring-[#F3C98B]" : ""
                }`}
              >
                <NavIcon tab={t.tab} active={active} className="h-5 w-5" />
              </span>
              <span className={active ? "font-black" : "font-semibold"}>{t.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
