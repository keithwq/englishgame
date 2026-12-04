"use client";

import type { EncounterConfig } from "@/game/types";

type ResultItem = { wordId: string; text: string; meaning: string; correct: boolean };

export default function BattleResult({
  enc, summary, results, onRetry, onBack,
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
    <div className="animate-pop space-y-4">
      <div className="rounded-3xl bg-white p-6 text-center shadow-lg ring-1 ring-black/5">
        <div className={`text-6xl ${cleared ? "animate-float" : "animate-shake"}`}>{cleared ? "💀" : "👾"}</div>
        <h2 className={`mt-2 text-xl font-extrabold ${cleared ? "text-ink" : "text-red-500"}`}>
          {cleared ? "试炼通过！" : "试炼失败"}
        </h2>
        {cleared && (
          <div className="mt-3 flex justify-center gap-2 text-4xl">
            {[1, 2, 3].map((n) => (
              <span key={n} className={n <= stars ? "animate-star-in" : "grayscale opacity-25"} style={{ animationDelay: `${(n - 1) * 160}ms` }}>⭐</span>
            ))}
          </div>
        )}
        <div className="mt-3 flex items-center justify-center gap-4 text-sm text-ink-soft">
          <span>拼对 {results.filter((r) => r.correct).length}/{results.length}</span>
          {summary?.heartsLeft != null && <span>剩余生命 {summary.heartsLeft}</span>}
        </div>
        {summary && (
          <div className="mt-4 grid grid-cols-3 gap-2">
            <Stat label="XP" value={`+${summary.xpEarned ?? 0}`} color="text-brand-600" />
            <Stat label="金币" value={`+${summary.coinsEarned ?? 0}`} color="text-amber-500" />
            <Stat label="语灵经验" value={`+${summary.pet?.xpGain ?? 0}`} color="text-mint-600" />
          </div>
        )}
        {summary?.awarded?.length > 0 && (
          <div className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm font-bold text-amber-700">
            🏆 获得 {summary.awarded.length} 个新收藏！
          </div>
        )}
      </div>

      <div className="flex gap-3">
        <button onClick={onRetry} className="flex-1 rounded-2xl bg-brand-500 py-3 text-sm font-extrabold text-white shadow active:scale-95">
          {cleared ? "再试一次" : "重试本关"}
        </button>
        <button onClick={onBack} className="flex-1 rounded-2xl bg-white py-3 text-sm font-bold text-ink ring-1 ring-black/10 active:scale-95">
          返回
        </button>
      </div>

      {results.length > 0 && (
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
          <h3 className="font-bold text-ink">📖 本局解析</h3>
          <ul className="mt-2 divide-y divide-black/5">
            {results.map((r, i) => (
              <li key={`${r.wordId}-${i}`} className="flex items-start gap-2 py-2.5">
                <span className={`mt-0.5 text-sm ${r.correct ? "text-mint-600" : "text-red-500"}`}>{r.correct ? "✅" : "❌"}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-ink">{r.text}</p>
                  <p className="text-xs text-ink-soft">{r.meaning}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-xl bg-cream/60 py-2">
      <div className={`text-lg font-black ${color}`}>{value}</div>
      <div className="text-[11px] text-ink-soft">{label}</div>
    </div>
  );
}