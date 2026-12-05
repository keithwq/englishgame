"use client";

// 句子引擎的牌桌皮肤：词块按语序拼成句子。
import type { SequenceRun, SequenceVariant } from "@/game/engines/sequence";

export default function SequenceBoard({
  variant, run, hintActive, hazardSeq, disabled, onSelectToken,
}: {
  variant: SequenceVariant;
  run: SequenceRun;
  hintActive: boolean;
  hazardSeq: number;
  disabled: boolean;
  onSelectToken: (token: string) => void;
}) {
  if (!run.current) {
    return <p className="rounded-2xl bg-white/5 px-4 py-6 text-center text-sm text-white/60">本关句子已全部修复。</p>;
  }
  const next = run.current.tokens[run.built.length] ?? "";

  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-bold tracking-wide text-white/45">把词块排成这句咒语</p>
          <h2 className="mt-0.5 truncate text-lg font-black text-white">{run.current.meaning}</h2>
        </div>
        <span className="shrink-0 rounded-full bg-white/10 px-2 py-1 text-[10px] font-bold text-white/60">
          {run.built.length}/{run.current.tokens.length} 块
        </span>
      </div>

      {hintActive && (
        <p className="animate-pop rounded-lg bg-amber-400/15 px-2 py-1 text-center text-xs font-bold text-amber-300 ring-1 ring-amber-300/30">
          灵光提示：下一个是 “{next}”
        </p>
      )}

      <div className="flex flex-wrap justify-center gap-1 rounded-xl bg-black/20 px-2 py-2 ring-1 ring-white/10">
        {run.current.tokens.map((t, i) => {
          const filled = i < run.built.length;
          return (
            <span key={i} className={`seq-slot ${filled ? "seq-slot-filled" : ""}`}>
              {filled ? t : "____"}
            </span>
          );
        })}
      </div>

      <div key={`haz-${hazardSeq}`} className={`flex flex-wrap justify-center gap-1.5 ${hazardSeq > 0 ? "animate-shake" : ""}`}>
        {run.options.map((token, i) => (
          <button
            key={`${token}-${i}`}
            onClick={() => onSelectToken(token)}
            disabled={disabled}
            className={`seq-chip ${variant === "river" ? "seq-chip-river" : ""}`}
          >
            {token}
          </button>
        ))}
      </div>
    </div>
  );
}