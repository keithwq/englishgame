"use client";

import type { EncounterConfig } from "@/game/types";
import {
  CheckIcon,
  CrossIcon,
  ScrollIcon,
  StarIcon,
  TrophyIcon,
} from "@/components/game/GameIcons";
import PetAvatar from "../game/PetAvatar";
import Monster from "./actors/Monster";

type ResultItem = { wordId: string; text: string; meaning: string; correct: boolean };

export default function BattleResult({
  enc,
  summary,
  results,
  onRetry,
  onBack,
}: {
  enc: EncounterConfig | null;
  summary: any;
  results: ResultItem[];
  onRetry: () => void;
  onBack: () => void;
}) {
  const cleared = Boolean(summary?.cleared);
  const stars = summary?.stars ?? 0;

  return (
    <div className="min-h-dvh bg-gradient-to-b from-[#171239] via-[#221a4d] to-[#131032] px-4 py-6 pt-safe pb-safe text-white">
      <div className="animate-pop space-y-4">
        <div className="game-card relative overflow-hidden rounded-3xl p-6 text-center">
          <div
            className={`pointer-events-none absolute -top-10 left-1/2 h-36 w-56 -translate-x-1/2 rounded-full blur-2xl ${
              cleared ? "bg-amber-300/20" : "bg-rose-500/20"
            }`}
          />
          <div className={`relative mx-auto h-28 w-28 ${cleared ? "animate-float" : "animate-shake"}`}>
            {cleared ? (
              <PetAvatar species={enc?.pet.species} cosmetics={enc?.pet.cosmetics} />
            ) : (
              <Monster kind={enc?.enemy.key ?? "confusling"} />
            )}
          </div>
          <h2 className={`mt-2 text-2xl font-black ${cleared ? "text-amber-200" : "text-rose-300"}`}>
            {cleared ? "试炼通过！" : "试炼失败"}
          </h2>

          {cleared && (
            <div className="mt-3 flex justify-center gap-2.5">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className={n <= stars ? "animate-star-in" : "opacity-30"}
                  style={{ animationDelay: `${(n - 1) * 160}ms` }}
                >
                  <StarIcon filled={n <= stars} className="h-9 w-9" />
                </div>
              ))}
            </div>
          )}

          <div className="mt-3 flex items-center justify-center gap-4 text-xs font-bold text-white/70">
            <span>
              拼对 {results.filter((r) => r.correct).length}/{results.length}
            </span>
            {summary?.heartsLeft != null && <span>剩余生命 {summary.heartsLeft}</span>}
          </div>

          {summary && (
            <div className="mt-4 grid grid-cols-3 gap-2">
              <Stat label="XP" value={`+${summary.xpEarned ?? 0}`} color="text-sky-300" />
              <Stat label="金币" value={`+${summary.coinsEarned ?? 0}`} color="text-amber-300" />
              <Stat label="语灵经验" value={`+${summary.pet?.xpGain ?? 0}`} color="text-emerald-300" />
            </div>
          )}

          {summary?.awarded?.length > 0 && (
            <div className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-amber-400/15 px-3 py-2 text-sm font-bold text-amber-200 ring-1 ring-amber-300/30">
              <TrophyIcon className="h-4 w-4" />
              <span>获得 {summary.awarded.length} 个新收藏！</span>
            </div>
          )}
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onRetry}
            className="game-btn-gold flex-1 py-3.5 text-sm font-black text-white"
          >
            {cleared ? "再试一次" : "重试本关"}
          </button>
          <button
            type="button"
            onClick={onBack}
            className="flex-1 rounded-2xl bg-white/10 py-3.5 text-sm font-bold text-white/90 ring-1 ring-white/15 transition active:scale-95"
          >
            返回地图
          </button>
        </div>

        {results.length > 0 && (
          <div className="game-card rounded-2xl p-4">
            <h3 className="flex items-center gap-1.5 font-extrabold text-white">
              <ScrollIcon className="h-4 w-4 text-amber-300" />
              <span>本局解析</span>
            </h3>
            <ul className="mt-2 divide-y divide-white/10">
              {results.map((r, i) => (
                <li key={`${r.wordId}-${i}`} className="flex items-start gap-2.5 py-2.5">
                  <span className={`mt-0.5 shrink-0 ${r.correct ? "text-emerald-400" : "text-rose-400"}`}>
                    {r.correct ? <CheckIcon className="h-4 w-4" /> : <CrossIcon className="h-4 w-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-white">{r.text}</p>
                    <p className="text-xs text-white/60">{r.meaning}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-xl bg-black/25 py-2.5 ring-1 ring-white/10">
      <div className={`text-lg font-black tabular-nums ${color}`}>{value}</div>
      <div className="text-[11px] text-white/55">{label}</div>
    </div>
  );
}
