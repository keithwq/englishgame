"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AdventureNodeDef, BossDef, BossQuestion } from "@/game/content/adventure";
import type { EquippedCosmetics } from "@/game/content/cosmetics";
import { speak } from "@/lib/tts";
import { withBasePath } from "@/lib/basePath";
import PetAvatar from "@/components/game/PetAvatar";
import { BackIcon, CheckIcon, CoinIcon, CrossIcon, SparkleIcon, StarIcon, SwordIcon } from "@/components/game/GameIcons";

const QUESTION_TIME_SEC = 15;

export default function BossDungeonClient({
  node,
  boss,
  courseCode,
  courseBadge,
  petSpecies,
  petName,
  petCosmetics,
  questions,
}: {
  node: AdventureNodeDef;
  boss: BossDef;
  courseCode: string;
  courseBadge: string;
  petSpecies: string;
  petName: string;
  petCosmetics: EquippedCosmetics;
  questions: BossQuestion[];
}) {
  const router = useRouter();
  const [phase, setPhase] = useState<"intro" | "battle" | "result">("intro");
  const [qIdx, setQIdx] = useState(0);
  const [secLeft, setSecLeft] = useState(QUESTION_TIME_SEC);
  const [picked, setPicked] = useState<number | null>(null);
  const [records, setRecords] = useState<{ q: BossQuestion; ok: boolean }[]>([]);
  const [summary, setSummary] = useState<{
    cleared: boolean;
    coinsEarned: number;
    stars: number;
    firstBossCollect: boolean;
    newlyUnlockedWorks: number;
  } | null>(null);

  const currentQ = questions[qIdx];
  const correctCount = records.filter((r) => r.ok).length;
  const totalCount = questions.length;
  const progressPct = Math.round((correctCount / Math.max(1, totalCount)) * 100);
  // nag（班主任）为耐心槽从 100% 归零；soothe / riddle 为开心/服气值从 0% 涨到 100%
  const meterPct = boss.mechanic === "nag" ? Math.max(0, 100 - progressPct) : progressPct;

  useEffect(() => {
    if (phase !== "battle" || picked !== null) return;
    const id = window.setInterval(() => {
      setSecLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, picked]);

  useEffect(() => {
    if (phase === "battle" && picked === null && secLeft <= 0) {
      handleAnswer(-1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secLeft, phase, picked]);

  async function finishBoss(finalRecords: { q: BossQuestion; ok: boolean }[]) {
    const hits = finalRecords.filter((r) => r.ok).length;
    const passNeed = Math.max(1, totalCount - 1); // 5 题至少对 4 题
    const cleared = hits >= passNeed;
    const stars = !cleared ? 0 : hits === totalCount ? 3 : 2;
    const score = Math.round((hits / Math.max(1, totalCount)) * 100);
    setPhase("result");

    try {
      const res = await fetch("/api/adventure/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nodeKey: node.key,
          courseCode,
          score,
          stars,
          cleared,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setSummary({
          cleared: json.data.cleared,
          coinsEarned: json.data.coinsEarned,
          stars: json.data.stars ?? stars,
          firstBossCollect: Boolean(json.data.firstBossCollect),
          newlyUnlockedWorks: json.data.newlyUnlockedWorks ?? 0,
        });
      } else {
        setSummary({ cleared, coinsEarned: cleared ? boss.coinReward : 0, stars, firstBossCollect: false, newlyUnlockedWorks: 0 });
      }
    } catch {
      setSummary({ cleared, coinsEarned: cleared ? boss.coinReward : 0, stars, firstBossCollect: false, newlyUnlockedWorks: 0 });
    }
    router.refresh();
  }

  function handleAnswer(optIdx: number) {
    if (!currentQ || picked !== null) return;
    setPicked(optIdx);
    const isOk = optIdx === currentQ.answer;
    const nextRecords = [...records, { q: currentQ, ok: isOk }];
    setRecords(nextRecords);

    window.setTimeout(() => {
      if (qIdx + 1 < questions.length) {
        setQIdx((i) => i + 1);
        setPicked(null);
        setSecLeft(QUESTION_TIME_SEC);
      } else {
        void finishBoss(nextRecords);
      }
    }, 650);
  }

  function retry() {
    setQIdx(0);
    setSecLeft(QUESTION_TIME_SEC);
    setPicked(null);
    setRecords([]);
    setSummary(null);
    setPhase("battle");
  }

  if (phase === "intro") {
    return (
      <div className="flex min-h-dvh flex-col justify-between px-4 py-5 pt-safe pb-safe">
        <div className="flex items-center justify-between">
          <Link
            href="/camp"
            className="inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1.5 text-xs font-extrabold text-slate-700 shadow-xs ring-1 ring-black/5"
          >
            <BackIcon className="h-3.5 w-3.5" />
            <span>返回地图</span>
          </Link>
          <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-black text-rose-700">
            {boss.mechanicName}
          </span>
        </div>

        <div className="my-auto rounded-3xl bg-white p-6 text-center shadow-xl ring-1 ring-black/5">
          <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-black text-amber-800">
            {node.zoneTitle} · 严肃考核副本（无提示）
          </span>
          <div className="mt-4 flex items-end justify-center gap-3">
            <div className="h-28 w-28 actor-bob-slow">
              <PetAvatar species={petSpecies} cosmetics={petCosmetics} />
            </div>
            <span className="mb-10 text-2xl font-black italic text-orange-500">VS</span>
            <div className="h-28 w-28 actor-bob">
              <img src={withBasePath(boss.image)} alt={boss.name} className="h-full w-full object-contain" />
            </div>
          </div>
          <h1 className="mt-2 text-2xl font-black text-slate-900">{boss.name}</h1>
          <p className="mt-1 rounded-2xl bg-amber-50 p-3 text-xs font-bold leading-relaxed text-amber-900">
            「{boss.introQuote}」
          </p>
          <p className="mt-3 text-xs text-slate-500">
            装载等级：<strong>{courseBadge}</strong> · 共 {totalCount} 题，答对 {totalCount - 1} 题即可劝退过关
          </p>

          <button
            type="button"
            onClick={() => {
              setSecLeft(QUESTION_TIME_SEC);
              setPhase("battle");
            }}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 py-3.5 text-base font-black text-white shadow-lg active:scale-95"
          >
            <SwordIcon className="h-5 w-5" />
            <span>开始交锋（+{boss.coinReward} 金币）</span>
          </button>
        </div>

        <div className="h-4" />
      </div>
    );
  }

  if (phase === "result") {
    const cleared = Boolean(summary?.cleared);
    const wrongList = records.filter((r) => !r.ok);

    return (
      <div className="min-h-dvh space-y-4 px-4 py-6 pt-safe pb-safe">
        <div className="rounded-3xl bg-white p-6 text-center shadow-xl ring-1 ring-black/5">
          <div className="mx-auto h-28 w-28 actor-bob-slow">
            {cleared ? (
              <PetAvatar species={petSpecies} cosmetics={petCosmetics} />
            ) : (
              <img src={withBasePath(boss.image)} alt={boss.name} className="h-full w-full object-contain" />
            )}
          </div>

          <h2 className={`mt-2 text-2xl font-black ${cleared ? "text-emerald-600" : "text-rose-600"}`}>
            {cleared ? `${boss.name} 败退认输啦！` : "差一点就压制住了！"}
          </h2>

          {cleared && (
            <>
              <div className="mt-2 flex justify-center gap-1.5">
                {[1, 2, 3].map((n) => (
                  <StarIcon key={n} filled={n <= (summary?.stars ?? 2)} className="h-7 w-7" />
                ))}
              </div>
              <p className="mt-3 rounded-2xl bg-emerald-50 p-3 text-xs font-bold text-emerald-900">
                「{boss.defeatQuote}」
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-800">
                  <CoinIcon className="h-4 w-4" />+{summary?.coinsEarned ?? boss.coinReward} 金币
                </span>
                {summary?.firstBossCollect && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-3 py-1 text-xs font-black text-sky-700">
                    <SparkleIcon className="h-3.5 w-3.5" />
                    已收入「击败图鉴名片」
                  </span>
                )}
                {(summary?.newlyUnlockedWorks ?? 0) > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-700">
                    踢馆成功 · 解锁本区 {summary?.newlyUnlockedWorks} 篇作品！
                  </span>
                )}
              </div>
            </>
          )}

          {!cleared && (
            <p className="mt-2 text-xs text-slate-600">
              本场答对 {correctCount}/{totalCount} 题（需至少答对 {totalCount - 1} 题），看看下面错词战报再来复仇！
            </p>
          )}
        </div>

        {/* 精准错词战报 */}
        {wrongList.length > 0 && (
          <div className="rounded-3xl bg-white p-4 shadow-md ring-1 ring-black/5">
            <h3 className="text-sm font-black text-rose-600">📋 错词战报（点喇叭听读强化）</h3>
            <ul className="mt-2 divide-y divide-slate-100">
              {wrongList.map(({ q }) => (
                <li key={q.id} className="flex items-start justify-between gap-2 py-2.5">
                  <div>
                    <div className="text-sm font-black text-slate-900">
                      {q.word} <span className="text-xs font-bold text-slate-500">· {q.meaning}</span>
                    </div>
                    <div className="text-xs text-slate-500">{q.explanation}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => speak(q.word, "en-US")}
                    className="shrink-0 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-700 ring-1 ring-sky-200"
                  >
                    🔊
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={retry}
            className="flex-1 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 py-3.5 text-sm font-black text-white shadow-md active:scale-95"
          >
            {cleared ? "再刷一次赚金币" : "立刻复仇再战"}
          </button>
          <Link
            href="/camp"
            className="flex-1 rounded-2xl bg-white py-3.5 text-center text-sm font-black text-slate-700 ring-1 ring-slate-200 active:scale-95"
          >
            回到大地图
          </Link>
        </div>
      </div>
    );
  }

  if (!currentQ) return null;

  return (
    <div className="flex min-h-dvh flex-col justify-between px-4 py-5 pt-safe pb-safe">
      {/* 顶部进度与倒计时 */}
      <div className="flex items-center justify-between">
        <Link
          href="/camp"
          className="inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1.5 text-xs font-extrabold text-slate-700 shadow-xs"
        >
          <BackIcon className="h-3.5 w-3.5" />
          <span>撤退</span>
        </Link>
        <span
          className={`rounded-full px-3 py-1 text-xs font-black tabular-nums ${
            secLeft <= 5 ? "bg-rose-100 text-rose-700" : "bg-white text-slate-700 shadow-xs"
          }`}
        >
          ⏳ {secLeft}s
        </span>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-800 tabular-nums">
          回合 {qIdx + 1}/{totalCount}
        </span>
      </div>

      {/* 双方对峙舞台 + 趣味状态条 */}
      <div className="my-auto space-y-4 py-3">
        <div className="rounded-3xl bg-white p-4 shadow-lg ring-1 ring-black/5">
          <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
            <span className="text-slate-700">{boss.name} · {boss.meterLabel}</span>
            <span className="tabular-nums text-orange-600">{meterPct}%</span>
          </div>
          <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                boss.mechanic === "nag"
                  ? "bg-gradient-to-r from-rose-500 to-amber-400"
                  : "bg-gradient-to-r from-emerald-400 to-teal-500"
              }`}
              style={{ width: `${meterPct}%` }}
            />
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <div className="h-24 w-24 shrink-0 actor-bob-slow">
              <PetAvatar species={petSpecies} cosmetics={petCosmetics} />
            </div>
            <div className="flex-1 rounded-2xl bg-amber-50 p-3 text-xs font-bold leading-relaxed text-amber-950 ring-1 ring-amber-200">
              「{currentQ.speakerLine}」
            </div>
            <div className="h-24 w-24 shrink-0 actor-bob">
              <img src={withBasePath(boss.image)} alt={boss.name} className="h-full w-full object-contain" />
            </div>
          </div>

          <h2 className="mt-4 text-center text-base font-black text-slate-900">
            {currentQ.prompt}
          </h2>
        </div>

        {/* 四选一考核 */}
        <div className="space-y-2.5">
          {currentQ.options.map((opt, idx) => {
            const isPicked = picked === idx;
            const isCorrect = idx === currentQ.answer;
            let cls = "bg-white text-slate-800 ring-1 ring-slate-200 hover:bg-amber-50";
            if (picked !== null) {
              if (isCorrect) cls = "bg-emerald-500 text-white ring-2 ring-emerald-600";
              else if (isPicked) cls = "bg-rose-500 text-white ring-2 ring-rose-600";
              else cls = "bg-white/60 text-slate-400 ring-1 ring-slate-200";
            }
            return (
              <button
                key={opt}
                type="button"
                disabled={picked !== null}
                onClick={() => handleAnswer(idx)}
                className={`flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-left text-sm font-extrabold shadow-xs transition active:scale-[0.98] ${cls}`}
              >
                <span>{opt}</span>
                {picked !== null && isCorrect && <CheckIcon className="h-4 w-4" />}
                {picked !== null && isPicked && !isCorrect && <CrossIcon className="h-4 w-4" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="text-center text-[11px] font-semibold text-slate-400">
        {petName} 正在协助你应对 {boss.name} 的考核 · 严格无提示模式
      </div>
    </div>
  );
}
