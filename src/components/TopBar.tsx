import Link from "next/link";
import { xpProgress } from "@/lib/gamification";

type TopUser = {
  id: string;
  name: string;
  avatar: string;
  xp: number;
  coins: number;
  level: number;
  streak: number;
};

export default function TopBar({ user }: { user: TopUser }) {
  const xp = xpProgress(user.xp);
  return (
    <header className="sticky top-0 z-20 border-b border-black/5 bg-white/85 backdrop-blur">
      <div className="mx-auto flex max-w-md items-center gap-3 px-4 py-2.5 pt-safe">
        <Link href="/profile" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-100 text-xl">
            {user.avatar}
          </span>
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate font-bold text-ink">{user.name}</span>
            <span className="rounded-full bg-brand-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
              Lv.{user.level}
            </span>
          </div>
          <div className="mt-0.5 flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600"
                style={{ width: `${xp.pct}%` }}
              />
            </div>
            <span className="text-[10px] text-ink-soft">
              {xp.into}/{xp.need} XP
            </span>
          </div>
        </div>
        <div className="flex flex-col items-end text-xs">
          <span className="font-bold text-brand-600">🪙 {user.coins}</span>
          <span className={user.streak > 0 ? "font-bold text-orange-500" : "text-ink-soft"}>
            🔥 {user.streak}
          </span>
        </div>
      </div>
    </header>
  );
}
