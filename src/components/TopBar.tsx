import Link from "next/link";
import { xpProgress } from "@/lib/gamification";
import { CoinIcon, FlameIcon } from "./game/GameIcons";
import PetAvatar from "./game/PetAvatar";

export type TopUser = {
  id: string;
  name: string;
  avatar: string;
  xp: number;
  coins: number;
  level: number;
  streak: number;
  petSpecies?: string;
  petName?: string;
};

export default function TopBar({ user }: { user: TopUser }) {
  const xp = xpProgress(user.xp);

  return (
    <header className="sticky top-0 z-20 border-b-2 border-[#EEDAC0] bg-[#FFFBF2]/95 text-[#2C221E] shadow-[0_6px_18px_rgba(20,16,45,0.22)] backdrop-blur-md">
      <div className="mx-auto flex max-w-md items-center gap-3 px-4 py-2.5 pt-safe">
        <Link href="/profile" className="flex shrink-0 items-center">
          <span className="grid h-10 w-10 place-items-center overflow-hidden rounded-full border-2 border-[#F5D6A7] bg-[#FFF4DC] p-0.5 shadow-xs">
            <PetAvatar species={user.petSpecies ?? "fox"} />
          </span>
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate font-black text-[#2C221E]">
              {user.name}
            </span>
            <span className="rounded-full border border-[#F5D6A7] bg-[#FFF0D1] px-1.5 py-0.5 text-[10px] font-black text-[#C8640A]">
              Lv.{user.level}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-2">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#F2E4CE]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FFA630] to-[#F06B1C]"
                style={{ width: `${xp.pct}%` }}
              />
            </div>
            <span className="text-[10px] font-bold tabular-nums text-[#8C7768]">
              {xp.into}/{xp.need} 星光
            </span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-0.5 text-xs">
          <span className="flex items-center gap-1 font-black tabular-nums text-[#B85D0E]">
            <CoinIcon className="h-3.5 w-3.5" />
            {user.coins}
          </span>
          <span
            className={`flex items-center gap-1 tabular-nums ${
              user.streak > 0 ? "font-bold text-[#D95B16]" : "font-semibold text-[#9A8578]"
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
