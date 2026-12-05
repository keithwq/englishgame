"use client";

// 咒语牌桌：拼词引擎的演出层。选卡抽牌、字母槽、字母牌堆。
// 规则（拼对/拼错）仍由 game/engines/assemble 计算，这里只做表现与逐字母反馈。

import { useEffect, useState } from "react";
import type { AssembleRun, AssembleVariant } from "@/game/engines/assemble";
import { spellGold } from "@/game/core/rewards";
import { playSfx } from "@/lib/sfx";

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
  onPickTile: (tileId: number, correctSoFar: boolean) => void;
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
    const timer = setTimeout(() => setHiddenId(null), 1600);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hazardSeq]);

  const current = run.current;
  const norm = current ? current.text.toLowerCase().replace(/[^a-z]/g, "") : "";
  const letters = norm.split("");
  const expected = run.holes.length > 0 ? run.holes.map((i) => letters[i]) : letters;
  const pickedChars = run.picked.map((id) => run.tiles.find((t) => t.id === id)?.ch ?? "");
  const slots = letters.map((ch, i) => {
    if (run.variant === "fill" && run.holes.length > 0) {
      const hi = run.holes.indexOf(i);
      return hi >= 0 ? pickedChars[hi] ?? "" : ch;
    }
    return i < run.picked.length ? pickedChars[i] ?? "" : "";
  });

  function pick(tileId: number) {
    if (!current) return;
    const idx = run.picked.length;
    const ch = run.tiles.find((t) => t.id === tileId)?.ch ?? "";
    onPickTile(tileId, ch === expected[idx]);
  }

  if (variant === "spell" && !current) {
    return (
      <div className="flex min-h-[15.5rem] flex-col justify-center">
        <p className="mb-2 text-center text-[11px] font-bold tracking-wide text-white/50">
          选择一张咒语卡 · 词越长法术越强
        </p>
        <div className="flex flex-wrap justify-center gap-2 pb-1">
          {run.hand.length === 0 && (
            <p className="rounded-2xl bg-white/5 px-4 py-6 text-center text-sm text-white/60">本关单词已全部施放。</p>
          )}
          {run.hand.map((unit, i) => {
            const len = unit.text.replace(/[^a-zA-Z]/g, "").length;
            return (
              <button
                key={unit.wordId}
                onClick={() => {
                  playSfx("card");
                  onSelectCard(unit.wordId);
                }}
                disabled={disabled}
                className={`spell-card ${unit.challenge ? "spell-card-gold" : `spell-card-c${i % 3}`}`}
              >
                <span className="spell-card-pin" aria-hidden>✦</span>
                <span className="mt-2 block px-1 text-center text-[15px] font-black leading-tight text-white drop-shadow">
                  {unit.meaning}
                </span>
                <span className="mt-auto flex w-full items-center justify-between px-1.5 pb-0.5 text-[10px] font-bold">
                  <span className="rounded-full bg-black/25 px-1.5 py-0.5 text-white/75">{len} 字母</span>
                  <span className="flex items-center gap-0.5 text-amber-200">
                    <span className="inline-block h-2 w-2 rounded-full bg-amber-300 ring-1 ring-amber-600" />
                    +{unit.challenge ? 5 : spellGold(len)}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-center text-[10px] text-white/35">点一下卡牌，把它的字母拼出来施法</p>
      </div>
    );
  }

  if (!current) {
    return <p className="rounded-2xl bg-white/5 px-4 py-6 text-center text-sm text-white/60">本关单词已全部施放。</p>;
  }

  const len = current.text.replace(/[^a-zA-Z]/g, "").length;

  return (
    <div className="space-y-2">
      {/* 词义 + 说明 */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-bold tracking-wide text-white/45">
            {variant === "dictation" ? "听发音，拼出咒语" : variant === "fill" ? "补全碑文上的缺口" : variant === "anagram" ? "按正确顺序点出字母" : "拼出单词 · 向怪物施法"}
          </p>
          <div className="mt-0.5 flex items-center gap-2">
            <h2 className="truncate text-xl font-black text-white">{current.meaning}</h2>
            {current.challenge && (
              <span className="shrink-0 rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-black text-amber-300 ring-1 ring-amber-300/40">
                挑战 +5
              </span>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="rounded-full bg-white/10 px-2 py-1 text-[10px] font-bold text-white/60">{len} 字母</span>
          <button
            onClick={onSpeak}
            className="grid h-9 w-9 place-items-center rounded-full bg-sky-400/20 text-sky-200 ring-1 ring-sky-300/30 active:scale-95"
            aria-label="播放发音"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 9v6h4l5 4V5L8 9z" />
              <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
            </svg>
          </button>
        </div>
      </div>

      {hintActive && (
        <p className="animate-pop rounded-lg bg-amber-400/15 px-2 py-1 text-center text-xs font-bold text-amber-300 ring-1 ring-amber-300/30">
          灵光提示：{current.text}
        </p>
      )}

      {/* 字母槽 */}
      <div className="flex flex-wrap justify-center gap-1 px-1 pt-1">
        {slots.map((ch, i) => {
          const filled = Boolean(ch);
          const isPickedSlot = run.variant !== "fill" ? i < run.picked.length : run.holes.indexOf(i) >= 0 && run.holes.indexOf(i) < run.picked.length;
          const ok = isPickedSlot ? pickedChars[run.variant === "fill" ? run.holes.indexOf(i) : i] === expected[run.variant === "fill" ? run.holes.indexOf(i) : i] : true;
          return (
            <span
              key={i}
              className={`slot ${filled ? (ok ? "slot-filled" : "slot-wrong") : ""} ${isPickedSlot && filled ? "animate-slot-pop" : ""}`}
            >
              {ch}
            </span>
          );
        })}
      </div>

      {/* 字母牌堆 */}
      <div className={`grid grid-cols-6 gap-1.5 pt-0.5 ${hiddenId != null ? "" : ""}`}>
        {run.tiles.map((tile) => {
          const used = run.picked.includes(tile.id);
          const hidden = hiddenId === tile.id;
          return (
            <button
              key={tile.id}
              onClick={() => pick(tile.id)}
              disabled={disabled || used || hidden}
              className={`tile ${used ? "tile-used" : ""} ${hidden ? "tile-fog" : ""}`}
            >
              {hidden ? (
                <svg viewBox="0 0 24 24" className="h-5 w-5 text-slate-300/80" fill="currentColor" aria-hidden>
                  <path d="M6.5 17a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 16.7 8.1 4.45 4.45 0 0 1 17 17z" opacity="0.75" />
                  <path d="M8.5 20h7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              ) : (
                tile.ch
              )}
            </button>
          );
        })}
      </div>

      {/* 底部操作 */}
      <div className="flex items-center justify-between pt-0.5">
        <button
          onClick={() => {
            playSfx("pop");
            onUndo();
          }}
          disabled={disabled || run.picked.length === 0}
          className="flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white/75 active:scale-95 disabled:opacity-35"
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 14 4 9l5-5" />
            <path d="M4 9h10a6 6 0 0 1 0 12h-3" />
          </svg>
          撤回
        </button>
        <span className="text-[10px] font-bold tabular-nums text-white/40">
          已拼 {run.picked.length}/{expected.length}
        </span>
      </div>
    </div>
  );
}