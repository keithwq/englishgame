"use client";

import type { EncounterConfig } from "@/game/types";
import { MINIGAME_DEFS } from "@/game/content/minigames";

export default function TrialIntroCard({ enc, onStart }: { enc: EncounterConfig; onStart: () => void }) {
  const def = MINIGAME_DEFS[enc.minigame];
  return (
    <div className="animate-pop rounded-3xl bg-white p-6 text-center shadow-lg ring-1 ring-black/5">
      <div className="text-6xl">{enc.pet.emoji}</div>
      <p className="mt-2 text-xs font-bold text-ink-soft">{enc.chapterTitle} · {enc.stageTitle}</p>
      <h1 className="mt-2 text-xl font-extrabold text-ink">{def.icon} {def.name}</h1>
      <p className="mt-2 text-sm text-ink-soft">{def.hint}</p>

      <div className="mt-4 flex items-center justify-center gap-3 rounded-2xl bg-cream/70 px-4 py-3">
        <span className="text-3xl">{enc.enemy.emoji}</span>
        <div className="text-left">
          <div className="text-sm font-bold text-ink">{enc.enemy.name}</div>
          <div className="text-[11px] text-ink-soft">{enc.mode === "boss" ? "章节 BOSS" : "拦路怪物"} · 生命 {enc.enemyMaxHp}</div>
        </div>
      </div>

      <button onClick={onStart} className="mt-5 w-full rounded-2xl bg-brand-500 py-3.5 text-lg font-extrabold text-white shadow-lg shadow-brand-500/30 active:scale-[0.98]">
        开始试炼 →
      </button>
    </div>
  );
}