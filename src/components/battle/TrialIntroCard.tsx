"use client";

import type { EncounterConfig } from "@/game/types";
import { MINIGAME_DEFS } from "@/game/content/minigames";
import { BackIcon, CrownIcon, SwordIcon } from "@/components/game/GameIcons";
import PetAvatar from "../game/PetAvatar";
import Monster from "./actors/Monster";

export default function TrialIntroCard({
  enc,
  onStart,
  onBack,
}: {
  enc: EncounterConfig;
  onStart: () => void;
  onBack: () => void;
}) {
  const def = MINIGAME_DEFS[enc.minigame];
  return (
    <div className="flex min-h-dvh flex-col justify-between bg-gradient-to-b from-[#171239] via-[#241c54] to-[#131032] px-4 py-5 pt-safe pb-safe text-white">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white/85 ring-1 ring-white/15 backdrop-blur-sm transition active:scale-95"
        >
          <BackIcon className="h-3.5 w-3.5" />
          <span>返回地图</span>
        </button>
        {enc.mode === "boss" && (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/25 px-2.5 py-1 text-[11px] font-black text-rose-200 ring-1 ring-rose-400/40">
            <CrownIcon className="h-3.5 w-3.5" />
            <span>章节 BOSS</span>
          </span>
        )}
      </div>

      <div className="animate-pop relative my-auto overflow-hidden rounded-3xl bg-gradient-to-b from-[#2c2564]/95 to-[#171239]/98 p-5 text-center shadow-[0_20px_50px_rgba(4,2,18,0.65)] ring-1 ring-white/15">
        <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-[#fdf3cf]/15 blur-2xl" />
        <p className="text-[11px] font-bold tracking-wide text-amber-200/75">
          {enc.chapterTitle} · {enc.stageTitle}
        </p>
        <h1 className="mt-1 text-2xl font-black text-white">{def.name}</h1>

        <div className="mt-4 flex items-end justify-center gap-2">
          <div className="actor-bob-slow h-32 w-32">
            <PetAvatar species={enc.pet.species} cosmetics={enc.pet.cosmetics} />
          </div>
          <span className="mb-12 rotate-[-8deg] text-2xl font-black italic text-amber-300 drop-shadow-[0_2px_0_rgba(0,0,0,0.45)]">
            VS
          </span>
          <div className="actor-bob h-32 w-32">
            <Monster kind={enc.enemy.key} />
          </div>
        </div>

        <p className="mt-2 px-2 text-xs leading-relaxed text-white/70">{def.hint}</p>

        <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-black/30 px-4 py-2.5 ring-1 ring-white/10">
          <span className="h-2.5 w-2.5 rounded-full bg-red-400 shadow-[0_0_8px_2px_rgba(248,113,113,0.6)]" />
          <span className="text-sm font-bold text-white">{enc.enemy.name}</span>
          <span className="text-[11px] text-white/55">
            {enc.mode === "boss" ? "章节 BOSS" : "拦路怪物"} · 生命 {enc.enemyMaxHp}
          </span>
        </div>

        <button
          type="button"
          onClick={onStart}
          className="game-btn-gold mt-5 flex w-full items-center justify-center gap-2 py-3.5 text-lg font-black text-white"
        >
          <SwordIcon className="h-5 w-5" />
          <span>开始试炼</span>
        </button>
      </div>

      <div className="h-4" aria-hidden />
    </div>
  );
}
