"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AGE_TIER_META,
  type AgeTier,
  type CampaignBossDef,
  type StageStoryLine,
} from "@/game/campaign";
import {
  PET_CATALOG,
  type EquippedCosmetics,
  type PetSpeciesDef,
} from "@/game/content/cosmetics";
import { getPetPassive, shouldShowStoryLineZh } from "@/game/phaserData";
import { speak, speakStoryQueue, stopSpeaking } from "@/lib/tts";
import { withBasePath } from "@/lib/basePath";
import PetAvatar from "@/components/game/PetAvatar";
import SafeArtImage from "@/components/game/SafeArtImage";
import { CheckIcon, LockIcon, SparkleIcon, SwordIcon } from "@/components/game/GameIcons";

export type CodexWorkItem = {
  nodeKey: string;
  ageTiers: AgeTier[];
  exclusivityTag: string;
  title: string;
  chapterTag: string;
  unlocked: boolean;
  unlockedInOtherCourse?: boolean;
  lines: StageStoryLine[];
};

export type CodexBossItem = {
  boss: CampaignBossDef;
  defeated: boolean;
  defeats: number;
};

export default function CodexClient({
  works,
  bossCards,
  activeTier,
  courseBadge,
  petSpecies,
  unlockedSpecies = [petSpecies],
  petCosmetics,
  initialOpenNodeKey,
  initialTab = "spirits",
}: {
  works: CodexWorkItem[];
  bossCards: CodexBossItem[];
  activeTier: AgeTier;
  courseBadge: string;
  petSpecies: string;
  unlockedSpecies?: string[];
  petCosmetics: EquippedCosmetics;
  initialOpenNodeKey?: string;
  initialTab?: "spirits" | "works" | "bosses";
}) {
  const router = useRouter();
  const hasUnlockedOutsideTier = works.some(
    (w) => w.unlocked && !w.ageTiers.includes(activeTier),
  );
  const [tab, setTab] = useState<"spirits" | "works" | "bosses">(
    initialOpenNodeKey ? "works" : initialTab,
  );
  const [activeSpecies, setActiveSpecies] = useState<string>(petSpecies);
  const [ownedSpecies, setOwnedSpecies] = useState<string[]>(unlockedSpecies);
  const [deployingKey, setDeployingKey] = useState<string | null>(null);
  const [codexToast, setCodexToast] = useState("");
  const [tierFilter, setTierFilter] = useState<"all" | AgeTier>(
    hasUnlockedOutsideTier || initialOpenNodeKey ? "all" : activeTier,
  );
  const [openWork, setOpenWork] = useState<CodexWorkItem | null>(() => {
    if (!initialOpenNodeKey) return null;
    return works.find((w) => w.nodeKey === initialOpenNodeKey && w.unlocked) ?? null;
  });
  const [ttsMode, setTtsMode] = useState<"bilingual" | "en">("bilingual");
  const [peekedLines, setPeekedLines] = useState<number[]>([]);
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

  function playLines(lines: StageStoryLine[], mode: "bilingual" | "en") {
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

  async function deploySpirit(spirit: PetSpeciesDef) {
    if (deployingKey) return;
    setDeployingKey(spirit.key);
    try {
      const res = await fetch("/api/pet/select", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ species: spirit.key }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setCodexToast(json.error || "切换失败");
        return;
      }
      setActiveSpecies(json.data.species);
      if (Array.isArray(json.data.unlockedSpecies)) {
        setOwnedSpecies(json.data.unlockedSpecies);
      }
      setCodexToast(`✨ 已派遣「${spirit.name}」出战星光庭院！`);
      router.refresh();
    } finally {
      setDeployingKey(null);
      window.setTimeout(() => setCodexToast(""), 2400);
    }
  }

  const filteredWorks =
    tierFilter === "all"
      ? [...works].sort((a, b) => Number(b.unlocked) - Number(a.unlocked))
      : works.filter((w) => w.ageTiers.includes(tierFilter));
  const unlockedWorks = filteredWorks.filter((w) => w.unlocked);
  const defeatedCount = bossCards.filter((b) => b.defeated).length;
  const ownedSet = new Set(ownedSpecies);
  const capturedSpirits = PET_CATALOG.filter((p) => p.tier === "captured");
  const partnerSpirits = PET_CATALOG.filter((p) => p.tier !== "captured");
  const capturedOwnedCount = capturedSpirits.filter((p) => ownedSet.has(p.key)).length;
  const totalCollectedCount = PET_CATALOG.filter((p) => ownedSet.has(p.key)).length;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="hero-title-light font-game-display text-xl font-black text-[#FFF8E7]">星语图鉴馆</h1>
        <p className="hero-subtitle-light text-xs font-bold text-amber-100/90">
          收编羁绊语灵、重温冒险篇章与辩论手帐 · {courseBadge}
        </p>
      </div>

      {codexToast && (
        <div className="rounded-2xl border border-[#F0DFC4] bg-[#FFFBF2] px-3.5 py-2 text-center text-xs font-black text-[#B86814] shadow">
          {codexToast}
        </div>
      )}

      {/* 顶部三页签 */}
      <div className="kid-card grid grid-cols-3 gap-1.5 rounded-2xl p-1.5">
        <button
          type="button"
          onClick={() => setTab("spirits")}
          className={`rounded-xl py-2.5 text-xs font-black transition ${
            tab === "spirits" ? "bg-[#FFB84D] text-white shadow-xs" : "text-[#7A685E]"
          }`}
        >
          🦊 语灵 ({totalCollectedCount}/{PET_CATALOG.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("works")}
          className={`rounded-xl py-2.5 text-xs font-black transition ${
            tab === "works" ? "bg-[#FFB84D] text-white shadow-xs" : "text-[#7A685E]"
          }`}
        >
          📖 篇章 ({works.filter((w) => w.unlocked).length}/{works.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("bosses")}
          className={`rounded-xl py-2.5 text-xs font-black transition ${
            tab === "bosses" ? "bg-[#FFB84D] text-white shadow-xs" : "text-[#7A685E]"
          }`}
        >
          🃏 对手 ({defeatedCount}/{bossCards.length})
        </button>
      </div>

      {/* Tab 0: 语灵收集图鉴 */}
      {tab === "spirits" && (
        <div className="space-y-4">
          <div className="kid-card rounded-[24px] p-4">
            <div className="flex items-center justify-between text-xs font-black">
              <span className="text-[#2C221E]">⚔️ 羁绊语灵名册</span>
              <span className="text-[#1E7A48]">
                已收编 {capturedOwnedCount}/{capturedSpirits.length}
              </span>
            </div>
            <p className="mt-1 text-xs font-medium text-[#7A685E]">
              在庭院战胜各关对手后即可收编，随时派遣并肩作战！
            </p>
            <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[#EFE4D2]">
              <div
                className="h-full bg-gradient-to-r from-[#FFB84D] to-[#2BB673] transition-all"
                style={{
                  width: `${Math.round((capturedOwnedCount / Math.max(1, capturedSpirits.length)) * 100)}%`,
                }}
              />
            </div>
          </div>

          <div className="space-y-2.5">
            {capturedSpirits.map((sp) => {
              const isOwned = ownedSet.has(sp.key);
              const isActive = activeSpecies === sp.key;
              const passive = getPetPassive(sp.key);
              return (
                <div
                  key={sp.key}
                  className={`kid-card rounded-[24px] p-4 transition ${
                    !isOwned ? "opacity-80" : ""
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl border border-[#EFE3D0] bg-[#FFF5DF] p-1.5">
                      {isOwned ? (
                        <PetAvatar species={sp.key} cosmetics={petCosmetics} />
                      ) : sp.artImage ? (
                        <SafeArtImage
                          src={withBasePath(sp.artImage)}
                          alt="未收编语灵"
                          className="h-full w-full object-contain opacity-25 grayscale"
                          fallbackEmoji={sp.emoji}
                          fallbackClassName="grid h-full w-full place-items-center text-3xl opacity-30 grayscale"
                        />
                      ) : (
                        <span className="text-3xl opacity-30 grayscale">{sp.emoji}</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-black text-[#2C221E]">
                          {isOwned ? sp.name : `???（${sp.trait}）`}
                        </span>
                        <span className="text-[11px] font-extrabold text-[#1E7A48]">
                          {passive.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium leading-relaxed text-[#7A685E]">
                        {isOwned ? sp.desc : sp.captureHint ?? "击败对应关卡的对手后即可收编。"}
                      </p>
                      <div className="mt-2.5 flex items-center gap-2">
                        {isOwned ? (
                          isActive ? (
                            <span className="inline-flex items-center gap-1 rounded-xl bg-[#EAF6EE] px-3 py-1.5 text-xs font-black text-[#1E7A48]">
                              <CheckIcon className="h-3.5 w-3.5" />
                              出战中
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={deployingKey === sp.key}
                              onClick={() => deploySpirit(sp)}
                              className="kid-btn-primary inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-black disabled:opacity-50"
                            >
                              <SwordIcon className="h-3.5 w-3.5" />
                              <span>{deployingKey === sp.key ? "派遣中…" : "派遣出战"}</span>
                            </button>
                          )
                        ) : (
                          <Link
                            href={`/play?stage=${sp.captureStageKey ?? AGE_TIER_META[activeTier].firstStageKey}`}
                            className="kid-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-xs font-black"
                          >
                            <LockIcon className="h-3.5 w-3.5" />
                            <span>前往收编 →</span>
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-1">
            <h2 className="mb-2 text-xs font-black tracking-wider text-amber-200/90">
              🌟 初始伙伴与稀有语灵
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              {partnerSpirits.map((sp) => {
                const isOwned = ownedSet.has(sp.key);
                const isActive = activeSpecies === sp.key;
                const passive = getPetPassive(sp.key);
                return (
                  <div
                    key={sp.key}
                    className={`kid-card flex flex-col justify-between rounded-2xl p-3 ${
                      !isOwned ? "opacity-80" : ""
                    }`}
                  >
                    <div>
                      <div className="mx-auto h-16 w-16">
                        <PetAvatar species={sp.key} cosmetics={petCosmetics} />
                      </div>
                      <div className="mt-1 text-center text-xs font-black text-[#2C221E]">
                        {sp.name}
                      </div>
                      <div className="mt-0.5 text-center text-[11px] font-bold text-[#1E7A48]">
                        {passive.label}
                      </div>
                    </div>
                    <div className="mt-2.5 text-center">
                      {isOwned ? (
                        isActive ? (
                          <span className="inline-block rounded-xl bg-[#EAF6EE] px-3 py-1 text-[11px] font-black text-[#1E7A48]">
                            ✓ 出战中
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={deployingKey === sp.key}
                            onClick={() => deploySpirit(sp)}
                            className="kid-btn-primary px-3 py-1 text-[11px] font-black"
                          >
                            派遣出战
                          </button>
                        )
                      ) : (
                        <Link
                          href="/pet"
                          className="kid-btn-secondary inline-block px-3 py-1 text-[11px] font-bold"
                        >
                          {sp.tier === "vip" ? "VIP 解锁" : `🪙${sp.unlockCoins} 解锁`}
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab 1: 冒险作品馆 */}
      {tab === "works" && (
        <div className="space-y-3">
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setTierFilter("all")}
              className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-black transition ${
                tierFilter === "all"
                  ? "bg-[#FFB84D] text-white shadow-xs"
                  : "bg-[#FFFBF2]/90 text-[#5B493F]"
              }`}
            >
              全部篇章
            </button>
            {(["fairytale", "campus", "youth", "global"] as AgeTier[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTierFilter(t)}
                className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-black transition ${
                  tierFilter === t
                    ? "bg-[#38BDF8] text-white shadow-xs"
                    : "bg-[#FFFBF2]/90 text-[#5B493F]"
                }`}
              >
                {AGE_TIER_META[t].name}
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
              className="kid-btn-primary flex w-full items-center justify-center gap-2 py-3 text-xs font-black"
            >
              <span>
                {playing
                  ? "⏸ 停止连播"
                  : `🔊 连续听读已解锁的 ${unlockedWorks.length} 篇故事`}
              </span>
            </button>
          )}

          <div className="space-y-2.5">
            {filteredWorks.map((w) => (
              <div
                key={w.nodeKey}
                className={`kid-card rounded-2xl p-4 transition ${
                  !w.unlocked ? "opacity-75" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-[11px] font-extrabold text-[#B86814]">
                      <span>{w.chapterTag}</span>
                      <span className="text-[#C7B59B]">·</span>
                      <span className="text-[#8B766A]">{w.lines.length} 句</span>
                    </div>
                    <h3 className="mt-0.5 truncate text-base font-black text-[#2C221E]">
                      {w.unlocked ? w.title : "???（未解锁）"}
                    </h3>
                    <p className="mt-0.5 truncate text-xs font-medium text-[#7A685E]">
                      {w.unlocked
                        ? w.lines[0]?.en
                        : w.unlockedInOtherCourse
                          ? "已在其他课程通关 · 本课程通关可解锁"
                          : "推进庭院冒险即可收录"}
                    </p>
                  </div>

                  {w.unlocked ? (
                    <button
                      type="button"
                      onClick={() => {
                        stopPlayback();
                        setPeekedLines([]);
                        setOpenWork(w);
                      }}
                      className="kid-btn-primary shrink-0 px-3.5 py-2 text-xs font-black"
                    >
                      翻看听读
                    </button>
                  ) : (
                    <Link
                      href={`/play?stage=${w.nodeKey}`}
                      className="kid-btn-secondary inline-flex shrink-0 items-center gap-1 px-3 py-2 text-xs font-bold"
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

      {/* Tab 2: BOSS 击败图鉴名片 */}
      {tab === "bosses" && (
        <div className="space-y-3">
          {bossCards.map(({ boss, defeated, defeats }) => (
            <div
              key={boss.key}
              className={`kid-card rounded-[24px] p-4 transition ${
                !defeated ? "opacity-80" : ""
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl border border-[#EFE3D0] bg-[#FFF5DF] p-1.5">
                  <SafeArtImage
                    src={withBasePath(boss.image)}
                    alt={boss.name}
                    className={`h-full w-full object-contain ${
                      !defeated ? "opacity-25 grayscale" : ""
                    }`}
                    fallbackEmoji="👑"
                    fallbackClassName={`grid h-full w-full place-items-center text-3xl ${
                      !defeated ? "opacity-30 grayscale" : ""
                    }`}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-base font-black text-[#2C221E]">
                      {defeated ? boss.name : "神秘守关对手"}
                    </span>
                    {defeated && (
                      <span className="text-xs font-extrabold text-[#1E7A48]">
                        击退 {defeats} 次
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-xs font-medium leading-relaxed text-[#7A685E]">
                    {defeated ? boss.roastBio : `提示：${boss.title}，在庭院击败后收集名片。`}
                  </p>

                  {defeated && (
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-bold italic text-[#B86814]">
                        “{boss.defeatQuote}”
                      </span>
                      <Link
                        href={`/play?stage=${boss.replayStageKey}`}
                        className="kid-btn-secondary inline-flex shrink-0 items-center gap-1 px-2.5 py-1 text-[11px] font-black"
                      >
                        <SwordIcon className="h-3 w-3" />
                        <span>重战</span>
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
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-xs sm:items-center"
          onClick={() => {
            stopPlayback();
            setOpenWork(null);
          }}
        >
          <div
            className="kid-card max-h-[85vh] w-full max-w-md overflow-y-auto rounded-[28px] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-11 w-11">
                  <PetAvatar species={activeSpecies} cosmetics={petCosmetics} />
                </div>
                <div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#B86814]">
                    <SparkleIcon className="h-3 w-3" />
                    {openWork.chapterTag}
                  </span>
                  <h3 className="font-game-display text-base font-black text-[#2C221E]">
                    {openWork.title}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                aria-label="关闭"
                onClick={() => {
                  stopPlayback();
                  setOpenWork(null);
                }}
                className="grid h-8 w-8 place-items-center rounded-full bg-[#EFE4D2] text-sm font-black text-[#7A685E]"
              >
                ✕
              </button>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 border-y border-[#EFE3D0] py-2.5">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  aria-pressed={ttsMode === "bilingual"}
                  onClick={() => {
                    setTtsMode("bilingual");
                    setPeekedLines([]);
                    if (playing) playLines(openWork.lines, "bilingual");
                  }}
                  className={`rounded-xl px-3 py-1 text-xs font-black ${
                    ttsMode === "bilingual" ? "bg-[#FFB84D] text-white" : "bg-[#F3E9D8] text-[#7A685E]"
                  }`}
                >
                  中英逐句
                </button>
                <button
                  type="button"
                  aria-pressed={ttsMode === "en"}
                  onClick={() => {
                    setTtsMode("en");
                    setPeekedLines([]);
                    if (playing) playLines(openWork.lines, "en");
                  }}
                  className={`rounded-xl px-3 py-1 text-xs font-black ${
                    ttsMode === "en" ? "bg-[#38BDF8] text-white" : "bg-[#F3E9D8] text-[#7A685E]"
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
                className="rounded-xl bg-[#EAF6EE] px-3.5 py-1.5 text-xs font-black text-[#1E7A48]"
              >
                {playing ? "⏸ 暂停" : "🔊 朗读故事"}
              </button>
            </div>

            <div className="mt-3 space-y-2">
              {openWork.lines.map((ln, idx) => {
                const peeked = peekedLines.includes(idx);
                const showZh = shouldShowStoryLineZh(ttsMode, peeked);
                return (
                  <div
                    key={idx}
                    className={`rounded-2xl border p-3 transition ${
                      activeLineIdx === idx
                        ? "border-[#F3B352] bg-[#FFF2D6]"
                        : "border-[#EADAC0] bg-white"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-extrabold text-[#2C221E]">{ln.en}</p>
                      <div className="flex shrink-0 items-center gap-1">
                        {ttsMode === "en" && (
                          <button
                            type="button"
                            onClick={() =>
                              setPeekedLines((prev) =>
                                prev.includes(idx)
                                  ? prev.filter((i) => i !== idx)
                                  : [...prev, idx],
                              )
                            }
                            className="rounded-xl bg-[#F3E9D8] px-2 py-0.5 text-[11px] font-black text-[#5B493F]"
                          >
                            {peeked ? "收起" : "译"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => speak(ln.en, "en-US")}
                          className="rounded-xl bg-[#EAF4FF] px-2 py-0.5 text-xs font-bold text-[#1E5B94]"
                        >
                          🔊
                        </button>
                      </div>
                    </div>
                    {showZh && <p className="mt-1 text-xs font-medium text-[#7A685E]">{ln.zh}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
