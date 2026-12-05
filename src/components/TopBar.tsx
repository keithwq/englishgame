import Link from "next/link";
import { xpProgress } from "@/lib/gamification";
import { CoinIcon, FlameIcon } from "./game/GameIcons";

export type TopUser = {
  id: string;
  name: string;
  avatar: string;
  xp: number;
  coins: number;
  level: number;
  streak: number;
};

export default function TopBar({
  user,
  theme = "light",
}: {
  user: TopUser;
  theme?: "light" | "dark";
}) {
  const xp = xpProgress(user.xp);
  const dark = theme === "dark";

  return (
    <header
      className={`sticky top-0 z-20 border-b backdrop-blur ${
        dark
          ? "border-white/10 bg-[#171239]/85 text-white"
          : "border-black/5 bg-white/85 text-ink"
      }`}
    >
      <div className="mx-auto flex max-w-md items-center gap-3 px-4 py-2.5 pt-safe">
        <Link href="/profile" className="flex items-center gap-2">
          <span
            className={`grid h-9 w-9 place-items-center rounded-full text-xl ${
              dark
                ? "bg-[#2a225d] ring-2 ring-amber-300/45 shadow-[0_0_12px_rgba(251,191,36,0.22)]"
                : "bg-brand-100"
            }`}
          >
            {user.avatar}
          </span>
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className={`truncate font-bold ${dark ? "text-white" : "text-ink"}`}>
              {user.name}
            </span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                dark
                  ? "bg-amber-400/20 text-amber-200 ring-1 ring-amber-300/35"
                  : "bg-brand-500 text-white"
              }`}
            >
              Lv.{user.level}
            </span>
          </div>
          <div className="mt-0.5 flex items-center gap-2">
            <div
              className={`h-1.5 flex-1 overflow-hidden rounded-full ${
                dark ? "bg-white/12" : "bg-black/10"
              }`}
            >
              <div
                className={`h-full rounded-full ${
                  dark
                    ? "bg-gradient-to-r from-amber-300 to-orange-400"
                    : "bg-gradient-to-r from-brand-400 to-brand-600"
                }`}
                style={{ width: `${xp.pct}%` }}
              />
            </div>
            <span className={`text-[10px] tabular-nums ${dark ? "text-white/60" : "text-ink-soft"}`}>
              {xp.into}/{xp.need} XP
            </span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-0.5 text-xs">
          <span
            className={`flex items-center gap-1 font-bold tabular-nums ${
              dark ? "text-amber-200" : "text-brand-600"
            }`}
          >
            <CoinIcon className="h-3.5 w-3.5" />
            {user.coins}
          </span>
          <span
            className={`flex items-center gap-1 tabular-nums ${
              user.streak > 0
                ? dark
                  ? "font-bold text-orange-300"
                  : "font-bold text-orange-500"
                : dark
                  ? "text-white/45"
                  : "text-ink-soft"
            }`}
          >
            <FlameIcon active={user.streak > 0} className="h-3.5 w-3.5" />
            {user.streak}
          </span>
        </div>
      </div>
    </header>
  );
}
