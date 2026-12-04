"use client";

import type { BattleState } from "@/game/core/battle";

export default function BattleHud({
  battle,
  minigameName,
  onSkill,
}: {
  battle: BattleState;
  minigameName: string;
  onSkill: (skill: "shield" | "hint" | "slow") => void;
}) {
  const hpPct = Math.max(0, Math.round((battle.enemyHp / Math.max(1, battle.enemyMaxHp)) * 100));
  const chargePct = battle.chargePhase === "charging"
    ? Math.round((battle.chargingMs / 5000) * 100)
    : Math.round((battle.chargeMs / Math.max(1, battle.chargeIntervalMs)) * 100);

  return (
    <div className="rounded-2xl bg-white/85 p-3 shadow-sm ring-1 ring-black/5 backdrop-blur">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-0.5 text-base">
          {Array.from({ length: battle.maxHearts }).map((_, i) => (
            <span key={i} className={i < battle.hearts ? "" : "grayscale opacity-30"}>❤️</span>
          ))}
          {battle.shieldActive && <span className="ml-1 text-xs font-bold text-sky-500">🛡️</span>}
        </div>
        <span className="text-[11px] font-bold text-ink-soft">{minigameName}</span>
        {battle.combo >= 2 ? (
          <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-extrabold text-orange-600">🔥 x{battle.combo}</span>
        ) : (
          <span className="text-[11px] text-ink-soft">连击</span>
        )}
      </div>

      <div className="mt-2 flex items-center gap-2">
        <span className="text-xs text-ink-soft">👾</span>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/10">
          <div className="h-full rounded-full bg-gradient-to-r from-red-400 to-red-600 transition-all" style={{ width: `${hpPct}%` }} />
        </div>
        <span className="text-[10px] font-bold text-ink-soft">{battle.enemyHp}/{battle.enemyMaxHp}</span>
      </div>

      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-black/10">
        <div className={`h-full rounded-full ${battle.chargePhase === "charging" ? "animate-pulse bg-amber-500" : "bg-sky-400"}`} style={{ width: `${Math.min(100, chargePct)}%` }} />
      </div>

      <div className="mt-2 flex justify-end gap-2">
        {(["shield", "hint", "slow"] as const).map((skill) => (
          <button
            key={skill}
            onClick={() => onSkill(skill)}
            disabled={battle.skills[skill] <= 0 || battle.phase !== "playing" || (skill === "shield" && battle.shieldActive)}
            className="rounded-full bg-cream px-3 py-1.5 text-xs font-bold text-ink shadow-sm ring-1 ring-black/5 active:scale-95 disabled:opacity-40"
          >
            {skill === "shield" ? "🛡️" : skill === "hint" ? "💡" : "⏳"} {battle.skills[skill]}
          </button>
        ))}
      </div>
    </div>
  );
}