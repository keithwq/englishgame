"use client";

import { useEffect, useState } from "react";
import type { AssembleRun, AssembleVariant } from "@/game/engines/assemble";
import { spellGold } from "@/game/core/rewards";

export default function AssembleBoard({
  variant, run, hintActive, hazardSeq, disabled,
  onSelectCard, onPickTile, onUndo, onSpeak,
}: {
  variant: AssembleVariant;
  run: AssembleRun;
  hintActive: boolean;
  hazardSeq: number;
  disabled: boolean;
  onSelectCard: (wordId: string) => void;
  onPickTile: (tileId: number) => void;
  onUndo: () => void;
  onSpeak: () => void;
}) {
  const [hiddenId, setHiddenId] = useState<number | null>(null);

  useEffect(() => {
    if (!hazardSeq || run.tiles.length === 0) return;
    const free = run.tiles.filter((t) => !run.picked.includes(t.id));
    if (free.length === 0) return;
    const tile = free[Math.floor(Math.random() * free.length)];
    setHiddenId(tile.id);
    const timer = setTimeout(() => setHiddenId(null), 1500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hazardSeq]);

  const current = run.current;
  const norm = current ? current.text.toLowerCase().replace(/[^a-z]/g, "") : "";
  const letters = norm.split("");
  const pickedChars = run.picked.map((id) => run.tiles.find((t) => t.id === id)?.ch ?? "");
  const slots = letters.map((ch, i) => {
    if (run.variant === "fill" && run.holes.length > 0) {
      const hi = run.holes.indexOf(i);
      return hi >= 0 ? pickedChars[hi] ?? "" : ch;
    }
    return pickedChars[i] ?? "";
  });

  return (
    <div className="space-y-3">
      {variant === "spell" && !current && (
        <div className="space-y-2">
          {run.hand.length === 0 && <p className="rounded-2xl bg-white p-4 text-center text-sm text-ink-soft">本关单词已全部施放。</p>}
          {run.hand.map((unit) => {
            const len = unit.text.replace(/[^a-zA-Z]/g, "").length;
            return (
              <button
                key={unit.wordId}
                onClick={() => onSelectCard(unit.wordId)}
                disabled={disabled}
                className={`flex w-full items-center justify-between rounded-2xl p-4 text-left shadow-sm ring-1 transition active:scale-[0.99] ${
                  unit.challenge ? "bg-amber-50 ring-amber-300" : "bg-white ring-black/5"
                }`}
              >
                <div>
                  <div className="font-extrabold text-ink">{unit.meaning}</div>
                  <div className="mt-0.5 text-[11px] text-ink-soft">
                    {unit.challenge ? "挑战成功 +5 金币" : `${len} 字母 · 施法 +${spellGold(len)} 金币`}
                  </div>
                </div>
                <span className={`text-2xl ${unit.challenge ? "animate-float" : ""}`}>{unit.challenge ? "✨" : "⚔️"}</span>
              </button>
            );
          })}
        </div>
      )}

      {current && (
        <div className="rounded-3xl bg-white p-5 shadow-lg ring-1 ring-black/5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-ink-soft">{variant === "dictation" ? "听发音，把单词拼出来" : "拼出这个单词，向敌人施法"}</p>
              <h2 className="mt-1 text-2xl font-black text-ink">{current.meaning}</h2>
              {current.challenge && <span className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">金色挑战 · 成功 +5 金币</span>}
            </div>
            <button onClick={onSpeak} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-100 text-2xl active:scale-95" aria-label="播放发音">
              🔊
            </button>
          </div>

          {hintActive && <p className="mt-2 text-center text-xs font-bold text-amber-600">灵光提示：{current.text}</p>}

          <div className="mt-4 flex flex-wrap justify-center gap-1.5">
            {slots.map((ch, i) => (
              <span
                key={i}
                className={`grid h-11 w-9 place-items-center rounded-lg border-b-2 text-xl font-black uppercase ${
                  ch ? "border-brand-500 bg-brand-50 text-brand-700" : "border-black/20 bg-black/[0.02] text-ink-soft/40"
                }`}
              >
                {ch}
              </span>
            ))}
          </div>

          <div className="mt-3 flex justify-center">
            <button
              onClick={onUndo}
              disabled={disabled || run.picked.length === 0}
              className="rounded-full bg-black/5 px-4 py-1.5 text-xs font-bold text-ink-soft active:scale-95 disabled:opacity-40"
            >
              ⌫ 撤回
            </button>
          </div>
        </div>
      )}

      {current && (
        <div className={`grid grid-cols-5 gap-2 ${hiddenId != null ? "animate-shake" : ""}`}>
          {run.tiles.map((tile) => {
            const used = run.picked.includes(tile.id);
            const hidden = hiddenId === tile.id;
            return (
              <button
                key={tile.id}
                onClick={() => onPickTile(tile.id)}
                disabled={disabled || used || hidden}
                className={`aspect-square rounded-2xl text-2xl font-black uppercase shadow-sm transition active:scale-95 ${
                  used || hidden
                    ? "bg-black/[0.04] text-ink-soft/30 shadow-none"
                    : "bg-white text-ink ring-1 ring-black/10 hover:bg-brand-50"
                }`}
              >
                {hidden ? "🌫️" : tile.ch}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}