"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavIcon } from "./game/GameIcons";

const TABS = [
  { href: "/camp", tab: "camp" as const, label: "地图" },
  { href: "/codex", tab: "codex" as const, label: "图鉴" },
  { href: "/pet", tab: "pet" as const, label: "语灵" },
  { href: "/profile", tab: "profile" as const, label: "我的" },
];

export default function BottomNav({ floating = false }: { floating?: boolean }) {
  const pathname = usePathname();

  return (
    <nav
      className={
        floating
          ? "fixed inset-x-0 bottom-3 z-30 px-4"
          : "fixed inset-x-0 bottom-0 z-30 border-t border-amber-900/10 bg-white/95 backdrop-blur-md"
      }
    >
      <div
        className={`mx-auto flex max-w-md items-stretch ${
          floating
            ? "rounded-3xl bg-white/92 px-2 py-1 shadow-[0_12px_32px_rgba(30,41,59,0.16)] ring-1 ring-amber-900/10 backdrop-blur-md"
            : "pb-safe"
        }`}
      >
        {TABS.map((t) => {
          const active = pathname === t.href || pathname.startsWith(t.href + "/");
          return (
            <Link
              key={t.href}
              href={t.href}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] transition ${
                active ? "text-orange-600" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <span
                className={`grid h-7 w-10 place-items-center rounded-full transition ${
                  active ? "scale-105 bg-orange-100 text-orange-600" : ""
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
