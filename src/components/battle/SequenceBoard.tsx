"use client";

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
    return <p className="rounded-2xl bg-white p-4 text-center text-sm text-ink-soft">本关句子已全部修复。</p>;
  }
  const next = run.current.tokens[run.built.length] ?? "";

  return (
    <div className="space-y-3">
      <div className="rounded-3xl bg-white p-5 shadow-lg ring-1 ring-black/5">
        <p className="text-xs text-ink-soft">把词块排成这句话</p>
        <h2 className="mt-1 text-lg font-black text-ink">{run.current.meaning}</h2>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {run.current.tokens.map((t, i) => (
            <span
              key={i}
              className={`rounded-lg px-2.5 py-1.5 text-sm font-bold ${
                i < run.built.length ? "bg-brand-50 text-brand-700" : "bg-black/[0.03] text-ink-soft/40"
              }`}
            >
              {i < run.built.length ? t : "___"}
            </span>
          ))}
        </div>

        {hintActive && <p className="mt-2 text-xs font-bold text-amber-600">灵光提示：下一个是 “{next}”</p>}
        {run.built.length > 0 && <p className="mt-2 text-xs text-ink-soft">已接：{run.built.join(" ")}</p>}
      </div>

      <div
        key={`haz-${hazardSeq}`}
        className={`flex flex-wrap justify-center gap-2 ${
          hazardSeq > 0 ? "animate-shake" : variant === "sentenceRain" ? "animate-float" : ""
        }`}
      >
        {run.options.map((token, i) => (
          <button
            key={`${token}-${i}`}
            onClick={() => onSelectToken(token)}
            disabled={disabled}
            className={`rounded-2xl px-4 py-3 text-base font-extrabold shadow-sm ring-1 active:scale-95 ${
              variant === "river"
                ? "rounded-full bg-sky-50 text-sky-800 ring-sky-200"
                : "bg-white text-ink ring-black/10"
            }`}
          >
            {token}
          </button>
        ))}
      </div>
    </div>
  );
}