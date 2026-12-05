"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AGE_TIER_META,
  type AgeTier,
  type BossDef,
  type ResolvedStoryLine,
} from "@/game/content/adventure";
import type { EquippedCosmetics } from "@/game/content/cosmetics";
import { speak, speakStoryQueue, stopSpeaking } from "@/lib/tts";
import { withBasePath } from "@/lib/basePath";
import PetAvatar from "@/components/game/PetAvatar";
import { LockIcon, SparkleIcon, SwordIcon } from "@/components/game/GameIcons";

export type CodexWorkItem = {
  nodeKey: string;
  worldKey: AgeTier;
  title: string;
  zoneTitle: string;
  unlocked: boolean;
  lines: ResolvedStoryLine[];
};

export type CodexBossItem = {
  boss: BossDef;
  defeated: boolean;
  defeats: number;
  replayNodeKey: string;
};

export default function CodexClient({
  works,
  bossCards,
  activeTier,
  courseBadge,
  petSpecies,
  petCosmetics,
}: {
  works: CodexWorkItem[];
  bossCards: CodexBossItem[];
  activeTier: AgeTier;
  courseBadge: string;
  petSpecies: string;
  petCosmetics: EquippedCosmetics;
}) {
  const [tab, setTab] = useState<"works" | "bosses">("works");
  const [tierFilter, setTierFilter] = useState<AgeTier>(activeTier);
  const [openWork, setOpenWork] = useState<CodexWorkItem | null>(null);
  const [ttsMode, setTtsMode] = useState<"bilingual" | "en">("bilingual");
  const [playing, setPlaying] = useState(false);
  const [activeLineIdx, setActiveLineIdx] = useState(-1);
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      stopRef.current?.();
      stopSpeaking();
    };
  }, []);

  function stopPlayback() {
    stopRef.current?.();
    stopRef.current = null;
    setPlaying(false);
    setActiveLineIdx(-1);
  }

  function playLines(lines: ResolvedStoryLine[], mode: "bilingual" | "en") {
    stopPlayback();
    setPlaying(true);
    stopRef.current = speakStoryQueue(
      lines.map((l) => ({ en: l.en, zh: l.zh })),
      {
        mode,
        onLineChange: (idx) => setActiveLineIdx(idx),
        onEnd: () => {
          setPlaying(false);
          setActiveLineIdx(-1);
        },
      },
    );
  }

  const filteredWorks = works.filter((w) => w.worldKey === tierFilter);
  const unlockedWorks = filteredWorks.filter((w) => w.unlocked);
  const defeatedCount = bossCards.filter((b) => b.defeated).length;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-black text-slate-900">冒险图鉴馆</h1>
        <p className="text-xs text-slate-500">
          收藏已解锁的有声作品与被你劝退/考倒的生活化 BOSS（当前教材：{courseBadge}）
        </p>
      </div>

      {/* 顶部双页签 */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-white p-1.5 shadow-xs ring-1 ring-black/5">
        <button
          type="button"
          onClick={() => setTab("works")}
          className={`rounded-xl py-2.5 text-xs font-black transition ${
            tab === "works" ? "bg-orange-500 text-white shadow" : "text-slate-600"
          }`}
        >
          📖 冒险作品 ({works.filter((w) => w.unlocked).length}/{works.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("bosses")}
          className={`rounded-xl py-2.5 text-xs font-black transition ${
            tab === "bosses" ? "bg-orange-500 text-white shadow" : "text-slate-600"
          }`}
        >
          🃏 BOSS 名片 ({defeatedCount}/{bossCards.length})
        </button>
      </div>

      {/* Tab 1: 冒险作品馆 */}
      {tab === "works" && (
        <div className="space-y-3">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {(["fairytale", "campus", "youth"] as AgeTier[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTierFilter(t)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-black transition ${
                  tierFilter === t
                    ? "bg-sky-500 text-white shadow-xs"
                    : "bg-white text-slate-600 ring-1 ring-slate-200"
                }`}
              >
                {AGE_TIER_META[t].name} · {AGE_TIER_META[t].workLabel}
              </button>
            ))}
          </div>

          {unlockedWorks.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (playing) {
                  stopPlayback();
                } else {
                  const allLines = unlockedWorks.flatMap((w) => w.lines);
                  playLines(allLines, ttsMode);
                }
              }}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 py-3 text-xs font-black text-white shadow-md active:scale-98"
            >
              <span>
                {playing
                  ? "⏸ 停止连播"
                  : `🔊 一键连播本栏全部 ${unlockedWorks.length} 篇已解锁作品`}
              </span>
            </button>
          )}

          <div className="space-y-2.5">
            {filteredWorks.map((w) => (
              <div
                key={w.nodeKey}
                className={`rounded-2xl p-4 ring-1 transition ${
                  w.unlocked
                    ? "bg-white shadow-sm ring-black/5"
                    : "bg-slate-100/80 ring-slate-200/80 opacity-80"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800">
                        {w.zoneTitle}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400">
                        {w.lines.length} 句
                      </span>
                    </div>
                    <h3 className="mt-1 truncate text-base font-black text-slate-900">
                      {w.unlocked ? w.title : "???（未解锁篇章）"}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {w.unlocked ? w.lines[0]?.en : "在大地图推进或踢馆本区即可收录"}
                    </p>
                  </div>

                  {w.unlocked ? (
                    <button
                      type="button"
                      onClick={() => {
                        stopPlayback();
                        setOpenWork(w);
                      }}
                      className="shrink-0 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-black text-white shadow-xs active:scale-95"
                    >
                      打开听读
                    </button>
                  ) : (
                    <Link
                      href={`/play/${w.nodeKey}`}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-white px-3 py-2 text-xs font-bold text-slate-600 ring-1 ring-slate-200"
                    >
                      <LockIcon className="h-3.5 w-3.5" />
                      <span>去解锁</span>
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: 生活化 BOSS 击败图鉴名片 */}
      {tab === "bosses" && (
        <div className="space-y-3">
          {bossCards.map(({ boss, defeated, defeats, replayNodeKey }) => (
            <div
              key={boss.key}
              className={`rounded-3xl p-4 ring-1 transition ${
                defeated
                  ? "bg-white shadow-sm ring-amber-200"
                  : "bg-slate-100/80 ring-slate-200"
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl bg-amber-50 p-1.5 ring-1 ring-amber-200/60">
                  <img
                    src={withBasePath(boss.image)}
                    alt={boss.name}
                    className={`h-full w-full object-contain ${
                      !defeated ? "brightness-0 opacity-30" : ""
                    }`}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-base font-black text-slate-900">
                        {defeated ? boss.name : "神秘生活 BOSS"}
                      </span>
                      <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                        {boss.mechanicName}
                      </span>
                    </div>
                    {defeated && (
                      <span className="text-[11px] font-black text-emerald-600">
                        已劝退 {defeats} 次
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {defeated ? boss.roastBio : `提示：称号「${boss.title}」，在大地图挑战后即可收集此名片。`}
                  </p>

                  {defeated && (
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="truncate text-[11px] font-semibold italic text-amber-700">
                        “{boss.defeatQuote}”
                      </span>
                      <Link
                        href={`/play/${replayNodeKey}`}
                        className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-amber-100 px-2.5 py-1 text-[11px] font-black text-amber-800"
                      >
                        <SwordIcon className="h-3 w-3" />
                        <span>再去刷金币</span>
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 作品双语阅读与朗读弹窗 */}
      {openWork && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-4 backdrop-blur-xs sm:items-center"
          onClick={() => {
            stopPlayback();
            setOpenWork(null);
          }}
        >
          <div
            className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-10 w-10">
                  <PetAvatar species={petSpecies} cosmetics={petCosmetics} />
                </div>
                <div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-black text-orange-600">
                    <SparkleIcon className="h-3 w-3" />
                    {AGE_TIER_META[openWork.worldKey].workLabel}
                  </span>
                  <h3 className="text-base font-black text-slate-900">{openWork.title}</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  stopPlayback();
                  setOpenWork(null);
                }}
                className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600"
              >
                关闭
              </button>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 border-y border-slate-100 py-2.5">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setTtsMode("bilingual");
                    if (playing) playLines(openWork.lines, "bilingual");
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-black ${
                    ttsMode === "bilingual" ? "bg-orange-500 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  中英逐句
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTtsMode("en");
                    if (playing) playLines(openWork.lines, "en");
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-black ${
                    ttsMode === "en" ? "bg-sky-500 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  纯英文
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  playing ? stopPlayback() : playLines(openWork.lines, ttsMode)
                }
                className="rounded-full bg-emerald-500 px-3.5 py-1.5 text-xs font-black text-white"
              >
                {playing ? "⏸ 暂停" : "🔊 朗读本篇"}
              </button>
            </div>

            <div className="mt-3 space-y-2.5">
              {openWork.lines.map((ln, idx) => (
                <div
                  key={idx}
                  className={`rounded-2xl p-3 transition ${
                    activeLineIdx === idx
                      ? "bg-amber-50 ring-2 ring-orange-400"
                      : "bg-slate-50 ring-1 ring-slate-200/70"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-extrabold text-slate-900">{ln.en}</p>
                    <button
                      type="button"
                      onClick={() => speak(ln.en, "en-US")}
                      className="shrink-0 rounded-full bg-white px-2 py-0.5 text-xs font-bold text-sky-600 ring-1 ring-sky-200"
                    >
                      🔊
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{ln.zh}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
