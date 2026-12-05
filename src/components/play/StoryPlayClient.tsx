"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AGE_TIER_META,
  type AdventureNodeDef,
  type ResolvedStoryLine,
} from "@/game/content/adventure";
import type { EquippedCosmetics } from "@/game/content/cosmetics";
import { speak, speakStoryQueue, stopSpeaking } from "@/lib/tts";
import PetAvatar from "@/components/game/PetAvatar";
import { BackIcon, BulbIcon, CheckIcon, CoinIcon, SparkleIcon, StarIcon } from "@/components/game/GameIcons";

type LetterTile = { id: string; char: string; used: boolean };

function buildTiles(word: string, seedOffset: number): LetterTile[] {
  const letters = word.toLowerCase().split("");
  const decoys = "aeiournstlcm".split("");
  const extraCount = Math.min(3, Math.max(1, Math.floor(letters.length / 3)));
  const pool = [...letters];
  for (let i = 0; i < extraCount; i++) {
    pool.push(decoys[(word.length + seedOffset + i * 3) % decoys.length]);
  }
  // 确定性洗牌，避免 SSR/客户端水合漂移
  for (let i = pool.length - 1; i > 0; i--) {
    const j = (i * 7 + seedOffset + word.charCodeAt(i % word.length)) % (i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.map((char, idx) => ({ id: `${seedOffset}-${idx}-${char}`, char, used: false }));
}

export default function StoryPlayClient({
  node,
  courseCode,
  courseBadge,
  petSpecies,
  petName,
  petCosmetics,
  lines,
}: {
  node: AdventureNodeDef;
  courseCode: string;
  courseBadge: string;
  petSpecies: string;
  petName: string;
  petCosmetics: EquippedCosmetics;
  lines: ResolvedStoryLine[];
}) {
  const router = useRouter();
  const [stepIdx, setStepIdx] = useState(0);
  const [tiles, setTiles] = useState<LetterTile[]>(() =>
    lines[0] ? buildTiles(lines[0].targetWord, 1) : [],
  );
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [hintCard, setHintCard] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [sceneDone, setSceneDone] = useState(false);

  // 通关双语作品演出状态
  const [completed, setCompleted] = useState(false);
  const [rewardInfo, setRewardInfo] = useState<{ coinsEarned: number; stars: number } | null>(null);
  const [ttsMode, setTtsMode] = useState<"bilingual" | "en">("bilingual");
  const [playingAudio, setPlayingAudio] = useState(false);
  const [activeLineIdx, setActiveLineIdx] = useState(-1);
  const stopQueueRef = useRef<(() => void) | null>(null);

  const currentLine = lines[stepIdx];
  const ageMeta = AGE_TIER_META[node.worldKey];

  useEffect(() => {
    return () => {
      stopQueueRef.current?.();
      stopSpeaking();
    };
  }, []);

  const maskedSentence = useMemo(() => {
    if (!currentLine) return "";
    const escaped = currentLine.targetWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`\\b${escaped}\\b`, "i");
    return currentLine.en.replace(regex, "______");
  }, [currentLine]);

  const builtWord = useMemo(() => {
    const map = new Map(tiles.map((t) => [t.id, t.char]));
    return pickedIds.map((id) => map.get(id) ?? "").join("");
  }, [tiles, pickedIds]);

  function startAudioPlayback(mode: "bilingual" | "en") {
    stopQueueRef.current?.();
    setPlayingAudio(true);
    stopQueueRef.current = speakStoryQueue(
      lines.map((l) => ({ en: l.en, zh: l.zh })),
      {
        mode,
        onLineChange: (idx) => setActiveLineIdx(idx),
        onEnd: () => {
          setPlayingAudio(false);
          setActiveLineIdx(-1);
        },
      },
    );
  }

  function stopAudioPlayback() {
    stopQueueRef.current?.();
    stopQueueRef.current = null;
    setPlayingAudio(false);
    setActiveLineIdx(-1);
  }

  async function finishStory(totalMistakes: number) {
    setCompleted(true);
    const stars = totalMistakes === 0 ? 3 : totalMistakes <= 2 ? 2 : 1;
    const score = Math.max(70, 100 - totalMistakes * 8);

    try {
      const res = await fetch("/api/adventure/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nodeKey: node.key,
          courseCode,
          score,
          stars,
          cleared: true,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setRewardInfo({ coinsEarned: json.data.coinsEarned, stars: json.data.stars });
      } else {
        setRewardInfo({ coinsEarned: node.coinReward, stars });
      }
    } catch {
      setRewardInfo({ coinsEarned: node.coinReward, stars });
    }
    router.refresh();
    startAudioPlayback(ttsMode);
  }

  function pickLetter(tileId: string) {
    if (!currentLine || sceneDone) return;
    const tile = tiles.find((t) => t.id === tileId);
    if (!tile || tile.used) return;

    const target = currentLine.targetWord.toLowerCase();
    const expectedChar = target[pickedIds.length];

    if (tile.char !== expectedChar) {
      // 宽容学习：不判负，立刻弹出清爽学习提示卡并朗读单词
      setMistakes((m) => m + 1);
      setHintCard(true);
      speak(currentLine.targetWord, "en-US");
      return;
    }

    const nextPicked = [...pickedIds, tileId];
    setTiles((prev) => prev.map((t) => (t.id === tileId ? { ...t, used: true } : t)));
    setPickedIds(nextPicked);

    if (nextPicked.length === target.length) {
      setSceneDone(true);
      setHintCard(false);
      speak(currentLine.en, "en-US");

      window.setTimeout(() => {
        if (stepIdx + 1 < lines.length) {
          const nextIdx = stepIdx + 1;
          setStepIdx(nextIdx);
          setTiles(buildTiles(lines[nextIdx].targetWord, nextIdx + 1));
          setPickedIds([]);
          setSceneDone(false);
          setHintCard(false);
        } else {
          void finishStory(mistakes);
        }
      }, 950);
    }
  }

  function undoLetter() {
    if (pickedIds.length === 0 || sceneDone) return;
    const lastId = pickedIds[pickedIds.length - 1];
    setPickedIds((prev) => prev.slice(0, -1));
    setTiles((prev) => prev.map((t) => (t.id === lastId ? { ...t, used: false } : t)));
  }

  if (completed) {
    return (
      <div className="flex min-h-dvh flex-col justify-between px-4 py-5 pt-safe pb-safe">
        <div className="space-y-4">
          {/* 顶部成就祝贺 */}
          <div className="rounded-3xl bg-white p-5 text-center shadow-lg ring-1 ring-amber-900/10">
            <div className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-black text-amber-800">
              <SparkleIcon className="h-3.5 w-3.5" />
              <span>已解锁「{ageMeta.workLabel}」并收入图鉴</span>
            </div>
            <div className="mx-auto mt-2 h-24 w-24 actor-bob-slow">
              <PetAvatar species={petSpecies} cosmetics={petCosmetics} />
            </div>
            <h1 className="text-xl font-black text-slate-900">{node.title}</h1>
            <div className="mt-2 flex items-center justify-center gap-3">
              <div className="flex gap-1">
                {[1, 2, 3].map((n) => (
                  <StarIcon
                    key={n}
                    filled={n <= (rewardInfo?.stars ?? 3)}
                    className="h-6 w-6"
                  />
                ))}
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-black text-amber-700 ring-1 ring-amber-200">
                <CoinIcon className="h-4 w-4" />
                +{rewardInfo?.coinsEarned ?? node.coinReward} 金币
              </span>
            </div>
          </div>

          {/* 完整作品播放与高亮台本 */}
          <div className="rounded-3xl bg-white p-4 shadow-lg ring-1 ring-black/5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setTtsMode("bilingual");
                    if (playingAudio) startAudioPlayback("bilingual");
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-black transition ${
                    ttsMode === "bilingual"
                      ? "bg-orange-500 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  中英逐句
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTtsMode("en");
                    if (playingAudio) startAudioPlayback("en");
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-black transition ${
                    ttsMode === "en"
                      ? "bg-sky-500 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  纯英文朗读
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  playingAudio ? stopAudioPlayback() : startAudioPlayback(ttsMode)
                }
                className="rounded-full bg-emerald-500 px-3.5 py-1.5 text-xs font-black text-white shadow-sm active:scale-95"
              >
                {playingAudio ? "⏸ 暂停朗读" : "🔊 朗读全文"}
              </button>
            </div>

            <div className="mt-3 space-y-2.5">
              {lines.map((ln, idx) => {
                const active = activeLineIdx === idx;
                return (
                  <div
                    key={idx}
                    className={`rounded-2xl p-3 transition ${
                      active
                        ? "bg-amber-50 ring-2 ring-orange-400"
                        : "bg-slate-50/80 ring-1 ring-slate-200/70"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-extrabold leading-relaxed text-slate-900">
                        {ln.en}
                      </p>
                      <button
                        type="button"
                        onClick={() => speak(ln.en, "en-US")}
                        className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-sky-600 ring-1 ring-sky-200"
                      >
                        🔊
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{ln.zh}</p>
                    <button
                      type="button"
                      onClick={() => speak(ln.vocab.word, "en-US")}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-orange-700 ring-1 ring-orange-200"
                    >
                      <span>📌 {ln.vocab.word}</span>
                      <span className="text-slate-400">{ln.vocab.phonetic}</span>
                      <span>{ln.vocab.meaning}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-4 flex gap-3">
          <Link
            href="/codex"
            onClick={stopAudioPlayback}
            className="flex-1 rounded-2xl bg-white py-3.5 text-center text-sm font-black text-slate-700 ring-1 ring-slate-200 active:scale-95"
          >
            去图鉴重温
          </Link>
          <Link
            href="/camp"
            onClick={stopAudioPlayback}
            className="flex-1 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 py-3.5 text-center text-sm font-black text-white shadow-md active:scale-95"
          >
            回到大地图 →
          </Link>
        </div>
      </div>
    );
  }

  if (!currentLine) return null;

  return (
    <div className="flex min-h-dvh flex-col justify-between px-4 py-5 pt-safe pb-safe">
      {/* 顶部栏 */}
      <div className="flex items-center justify-between">
        <Link
          href="/camp"
          className="inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1.5 text-xs font-extrabold text-slate-700 shadow-xs ring-1 ring-black/5"
        >
          <BackIcon className="h-3.5 w-3.5" />
          <span>返回地图</span>
        </Link>
        <div className="flex items-center gap-1.5">
          <span className="rounded-full bg-sky-100 px-2.5 py-1 text-[10px] font-black text-sky-700">
            {courseBadge}
          </span>
          <span className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-black text-orange-600 shadow-xs tabular-nums">
            分镜 {stepIdx + 1}/{lines.length}
          </span>
        </div>
      </div>

      {/* 剧情分镜展示舞台 */}
      <div className="my-auto space-y-4 py-3">
        <div className="rounded-3xl bg-white p-5 shadow-lg ring-1 ring-amber-900/10">
          <div className="flex items-center justify-between text-[11px] font-extrabold text-orange-600">
            <span>{node.title}</span>
            <span>{ageMeta.workLabel}</span>
          </div>

          <div className="mt-3 flex items-center gap-3 rounded-2xl bg-gradient-to-r from-sky-50 to-amber-50 p-3">
            <div className="h-20 w-20 shrink-0 actor-bob-slow">
              <PetAvatar species={petSpecies} cosmetics={petCosmetics} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold leading-relaxed text-slate-700">
                {currentLine.sceneHint}
              </p>
              <button
                type="button"
                onClick={() => speak(currentLine.en, "en-US")}
                className="mt-2 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-black text-sky-700 shadow-xs ring-1 ring-sky-200 active:scale-95"
              >
                <span>🔊 听本句整句发音</span>
              </button>
            </div>
          </div>

          {/* 待补全的中英文台词 */}
          <div className="mt-4 space-y-1.5 text-center">
            <p className="text-base font-black leading-relaxed text-slate-900">
              {sceneDone ? currentLine.en : maskedSentence}
            </p>
            <p className="text-xs font-semibold text-slate-500">{currentLine.zh}</p>
          </div>

          {/* 拼词槽位 */}
          <div className="mt-4 flex items-center justify-center gap-1.5">
            {currentLine.targetWord.split("").map((_, i) => {
              const ch = builtWord[i] ?? "";
              return (
                <span
                  key={i}
                  className={`grid h-10 w-8 place-items-center rounded-xl border-2 text-base font-black uppercase transition ${
                    sceneDone
                      ? "border-emerald-400 bg-emerald-50 text-emerald-700"
                      : ch
                        ? "border-orange-400 bg-orange-50 text-orange-700"
                        : "border-slate-200 bg-slate-50 text-slate-300"
                  }`}
                >
                  {ch || "•"}
                </span>
              );
            })}
          </div>

          {/* 宽容学习轻提示卡 */}
          {hintCard && !sceneDone && (
            <div className="mt-3 flex items-center justify-between rounded-2xl bg-amber-50 px-3.5 py-2.5 text-xs ring-1 ring-amber-300">
              <div className="flex items-center gap-2 text-amber-900">
                <BulbIcon className="h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  提示：<strong className="font-black">{currentLine.vocab.word}</strong>{" "}
                  <span className="text-amber-700">{currentLine.vocab.phonetic}</span> ·{" "}
                  {currentLine.vocab.meaning}
                </span>
              </div>
              <button
                type="button"
                onClick={() => speak(currentLine.vocab.word, "en-US")}
                className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-amber-700"
              >
                🔊
              </button>
            </div>
          )}

          {sceneDone && (
            <div className="mt-3 flex items-center justify-center gap-1 text-xs font-black text-emerald-600">
              <CheckIcon className="h-4 w-4" />
              <span>分镜解锁！{petName} 正在记录这句台词…</span>
            </div>
          )}
        </div>

        {/* 字母选词区 */}
        <div className="rounded-3xl bg-white/90 p-4 shadow-md ring-1 ring-black/5">
          <div className="mb-2.5 flex items-center justify-between text-xs font-bold text-slate-500">
            <span>
              点选字母拼出「{currentLine.vocab.meaning}」
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setHintCard(true);
                  speak(currentLine.vocab.word, "en-US");
                }}
                className="text-sky-600 hover:underline"
              >
                💡 看提示
              </button>
              {pickedIds.length > 0 && !sceneDone && (
                <button
                  type="button"
                  onClick={undoLetter}
                  className="text-orange-600 hover:underline"
                >
                  撤回
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            {tiles.map((t) => (
              <button
                key={t.id}
                type="button"
                disabled={t.used || sceneDone}
                onClick={() => pickLetter(t.id)}
                className={`h-11 min-w-[2.6rem] rounded-2xl px-3 text-base font-black uppercase transition active:scale-90 ${
                  t.used
                    ? "bg-slate-100 text-slate-300"
                    : "bg-gradient-to-b from-white to-amber-50 text-slate-800 shadow-sm ring-1 ring-amber-300 hover:bg-amber-100"
                }`}
              >
                {t.char}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="text-center text-[11px] font-semibold text-slate-400">
        {petName} 的所有分镜台词将在通关后合成完整作品并用语音朗读
      </div>
    </div>
  );
}
