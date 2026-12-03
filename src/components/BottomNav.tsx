"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/dashboard", label: "冒险", icon: "🏕️" },
  { href: "/courses", label: "地图", icon: "🗺️" },
  { href: "/community", label: "社区", icon: "🏆" },
  { href: "/pet", label: "伙伴", icon: "🦊" },
  { href: "/profile", label: "我的", icon: "👤" },
];

export default function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-black/5 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-md items-stretch pb-safe">
        {TABS.map((t) => {
          const active = pathname === t.href || pathname.startsWith(t.href + "/");
          return (
            <Link
              key={t.href}
              href={t.href}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] transition ${
                active ? "text-brand-600" : "text-ink-soft"
              }`}
            >
              <span className={`text-xl transition ${active ? "scale-110" : ""}`}>{t.icon}</span>
              <span className={active ? "font-bold" : ""}>{t.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
