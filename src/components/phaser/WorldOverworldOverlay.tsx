"use client";

import { useState } from "react";
import {
  AGE_TIER_META,
  getStageBriefing,
  type AgeTier,
  type CampaignProgressSummary,
  type CampaignStageDef,
} from "@/game/campaign";
import { capturedSpiritForStage, petSpeciesDef } from "@/game/content/cosmetics";
import type { ChapterTwoTopicUnit } from "@/game/chapterTwo";
import { getAgeTierUiTheme, type WeakWordSeed } from "@/game/phaserData";
import { withBasePath } from "@/lib/basePath";
import { LockIcon, StarIcon, SwordIcon } from "@/components/game/GameIcons";
import SafeArtImage from "@/components/game/SafeArtImage";

const TIER_MAP_BG: Record<AgeTier, string> = {
  fairytale: "/game-art/v9/map-fairytale.svg",
  campus: "/game-art/v9/map-campus.svg",
  youth: "/game-art/v9/map-mystery.svg",
  global: "/game-art/v9/map-mystery.svg",
};

const NODE_COORDS_BY_COUNT: Record<number, { x: number; y: number }[]> = {
  3: [
    { x: 22, y: 66 },
    { x: 52, y: 40 },
    { x: 80, y: 64 },
  ],
  4: [
    { x: 18, y: 68 },
    { x: 42, y: 36 },
    { x: 66, y: 64 },
    { x: 84, y: 32 },
  ],
};

export default function WorldOverworldOverlay({
  campaign,
  activeAgeTier,
  courseCode,
  courseTitle,
  todayTrialCount = 0,
  chapter2Units = [],
  chapter2LaunchingSlug = null,
  petSpecies,
  unlockedSpecies,
  weakWords,
  onClose,
  onEnterLocalMap,
  onDirectBattle,
  onStartRevenge,
  onStartDailyTrial,
  onLaunchChapterTwoUnit,
  onOpenSettings,
}: {
  campaign: CampaignProgressSummary;
  activeAgeTier: AgeTier;
  courseCode: string;
  courseTitle?: string;
  todayTrialCount?: number;
  chapter2Units?: ChapterTwoTopicUnit[];
  chapter2LaunchingSlug?: string | null;
  petSpecies: string;
  unlockedSpecies: string[];
  weakWords: WeakWordSeed[];
  onClose: () => void;
  onEnterLocalMap: (stage: CampaignStageDef) => void;
  onDirectBattle: (stage: CampaignStageDef) => void;
  onStartRevenge: () => void;
  onStartDailyTrial: () => void;
  onLaunchChapterTwoUnit?: (unit: ChapterTwoTopicUnit) => void;
  onOpenSettings?: () => void;
}) {
  const defaultStageKey =
    campaign.currentStage?.key ?? campaign.stages[0]?.stage.key ?? "ch1_bee_meadow";
  const [selectedKey, setSelectedKey] = useState<string>(defaultStageKey);
  const [chapterTab, setChapterTab] = useState<"ch1" | "ch2">("ch1");

  const selectedEntry =
    campaign.stages.find((s) => s.stage.key === selectedKey) ?? campaign.stages[0];
  const ageMeta = AGE_TIER_META[activeAgeTier];
  const tierTheme = getAgeTierUiTheme(activeAgeTier);
  const ownedSet = new Set(unlockedSpecies);
  const petDef = petSpeciesDef(petSpecies);
  const coords =
    NODE_COORDS_BY_COUNT[campaign.stages.length] ??
    campaign.stages.map((_, i) => ({
      x: 16 + Math.round((i / Math.max(1, campaign.stages.length - 1)) * 68),
      y: i % 2 === 0 ? 64 : 36,
    }));

  const selectedBrief = selectedEntry
    ? getStageBriefing(selectedEntry.stage.key, courseCode, activeAgeTier)
    : null;
  const selectedSpirit = selectedEntry
    ? capturedSpiritForStage(selectedEntry.stage.key)
    : undefined;

  return (
    <div className="absolute inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#08071a] text-white select-none">
      {/* 主题世界地图水彩底图 + 暗金夜色滤镜 */}
      <img
        src={withBasePath(TIER_MAP_BG[activeAgeTier])}
        alt=""
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#070618]/90 via-[#120e2b]/72 to-[#070618]/96" />

      {/* 顶部世界图鉴标题栏 */}
      <header className="relative z-10 flex items-center justify-between gap-2 border-b border-white/15 bg-[#0d0a22]/85 px-4 py-3 pt-safe backdrop-blur-md">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] font-extrabold text-amber-200">
            <span>{tierTheme.badgeLabel}</span>
            <span className="text-white/30">·</span>
            <span className="text-emerald-300">
              已完成 {campaign.clearedCount}/{campaign.totalCount}
            </span>
          </div>
          <h2 className="font-game-display mt-0.5 truncate text-lg font-black text-[#FFF3D6]">
            {ageMeta.worldTitle}
          </h2>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="打开设置"
              title="系统设置"
              className="grid h-8 w-8 place-items-center rounded-full border border-white/20 bg-white/10 text-sm text-[#FFF3D6] hover:bg-white/20 active:scale-95"
            >
              ⚙
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-full border border-[#F0DFC4] bg-[#FFFBF2]/95 px-3.5 py-1.5 text-xs font-black text-[#2C221E] shadow-xs active:scale-95"
          >
            返回庭院
          </button>
        </div>
      </header>

      {/* 顶部大词库日常试炼入口卡 + 第一章/第二章切换 */}
      <div className="relative z-10 mx-auto w-full max-w-md space-y-2 px-3 pt-2">
        <button
          type="button"
          data-daily-trial-cta="overworld"
          onClick={onStartDailyTrial}
          className="flex w-full items-center justify-between gap-2.5 rounded-2xl border border-amber-300/45 bg-gradient-to-r from-indigo-950/90 via-[#1d1744]/90 to-sky-950/90 px-3.5 py-2.5 text-left shadow-md backdrop-blur-md transition hover:border-amber-300/75 active:scale-[0.99]"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-black text-[#FFF3D6]">
              <span>✨ 今日词灵试炼</span>
              <span className="truncate rounded-full bg-white/12 px-2 py-0.5 text-[10px] font-extrabold text-amber-200">
                {courseTitle || courseCode}
              </span>
              <span className="shrink-0 text-[10px] font-bold text-emerald-300">
                今日 {todayTrialCount} 轮
              </span>
            </div>
            <div className="mt-0.5 truncate text-[11px] font-medium text-sky-100/80">
              从当前教材大词库智能抽词（含 FSRS 到期复习）
            </div>
          </div>
          <span className="shrink-0 rounded-xl bg-amber-400 px-3 py-1.5 text-[11px] font-black text-[#2a1506]">
            开练 →
          </span>
        </button>

        {chapter2Units.length > 0 && (
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/15 bg-[#0d0a22]/85 p-1 text-xs font-black">
            <button
              type="button"
              data-overworld-tab="ch1"
              onClick={() => setChapterTab("ch1")}
              className={`rounded-lg py-1.5 transition ${
                chapterTab === "ch1"
                  ? "bg-amber-400 text-[#2a1506]"
                  : "text-white/75 hover:bg-white/10"
              }`}
            >
              第一章主线 ({campaign.clearedCount}/{campaign.totalCount})
            </button>
            <button
              type="button"
              data-overworld-tab="ch2"
              onClick={() => setChapterTab("ch2")}
              className={`rounded-lg py-1.5 transition ${
                chapterTab === "ch2"
                  ? "bg-sky-400 text-[#0c1a2e]"
                  : "text-white/75 hover:bg-white/10"
              }`}
            >
              {campaign.allCleared ? "✦ " : "🔒 "}第二章专题 ({chapter2Units.length})
            </button>
          </div>
        )}
      </div>

      {chapterTab === "ch2" ? (
        <div
          data-chapter2-section="overworld"
          className="relative z-10 mx-auto my-2 flex w-full max-w-md flex-1 flex-col overflow-y-auto px-3 pb-4 pb-safe"
        >
          <div className="rounded-2xl border border-sky-300/25 bg-[#0f0b26]/82 p-3 text-xs text-sky-100/90 backdrop-blur-md">
            <div className="flex items-center justify-between gap-2 font-black text-[#FFF3D6]">
              <span>CHAPTER II · 教材专题微关卡</span>
              <span className="text-[11px] font-bold text-sky-300">
                {campaign.allCleared ? "已全部解锁" : "通关第一章后解锁"}
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-white/70">
              基于当前教材全量词库动态切分专题，每关结合 FSRS 智能抽词；高龄/雅思档自动激活同义替换与听英音直拼。
            </p>
          </div>
          <div className="mt-2.5 space-y-2">
            {chapter2Units.map((unit) => {
              const launching = chapter2LaunchingSlug === unit.topicSlug;
              return (
                <div
                  key={unit.nodeKey}
                  data-chapter2-unit={unit.topicSlug}
                  className={`rounded-2xl border p-3 backdrop-blur-md ${
                    unit.unlocked
                      ? "border-sky-300/35 bg-[#120e30]/88"
                      : "border-white/12 bg-[#0d0a22]/75 opacity-75"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-amber-200">
                        <span>{unit.badge}</span>
                        <span className="text-white/30">·</span>
                        <span className="text-sky-200">{unit.wordCount} 词</span>
                        {unit.cleared && (
                          <span className="text-amber-300">{"★".repeat(unit.stars)}</span>
                        )}
                      </div>
                      <div className="mt-0.5 truncate text-sm font-black text-white">
                        {unit.title}
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-white/65">
                        {unit.sampleWords.join(" · ")}
                      </div>
                    </div>
                    {unit.unlocked && onLaunchChapterTwoUnit ? (
                      <button
                        type="button"
                        disabled={Boolean(chapter2LaunchingSlug)}
                        onClick={() => onLaunchChapterTwoUnit(unit)}
                        className="shrink-0 rounded-xl bg-sky-400 px-3 py-2 text-xs font-black text-[#0c1a2e] shadow-xs active:scale-95 disabled:opacity-50"
                      >
                        {launching ? "组卷中…" : unit.cleared ? "再刷 →" : "进入 →"}
                      </button>
                    ) : (
                      <span className="shrink-0 rounded-xl bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-white/60">
                        🔒 未解锁
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <>

      {/* 中部：大地图星光航线与区域节点 */}
      <div className="relative z-10 mx-auto my-auto w-full max-w-md flex-1 overflow-hidden px-3 py-2">
        <div className="relative h-full min-h-[250px] w-full rounded-3xl border border-amber-300/25 bg-[#0f0b26]/65 shadow-inner backdrop-blur-[2px]">
          {/* 连接路线 SVG */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden
          >
            {coords.slice(0, -1).map((pt, i) => {
              const next = coords[i + 1];
              const stageUnlocked = campaign.stages[i + 1]?.unlocked;
              return (
                <line
                  key={i}
                  x1={pt.x}
                  y1={pt.y}
                  x2={next.x}
                  y2={next.y}
                  stroke={stageUnlocked ? "#fbbf24" : "rgba(255,255,255,0.22)"}
                  strokeWidth={stageUnlocked ? "1.1" : "0.7"}
                  strokeDasharray={stageUnlocked ? "0" : "2.5 2"}
                />
              );
            })}
          </svg>

          {/* 节点列表 */}
          {campaign.stages.map((entry, idx) => {
            const pt = coords[idx] ?? { x: 50, y: 50 };
            const isSelected = entry.stage.key === selectedEntry?.stage.key;
            const brief = getStageBriefing(entry.stage.key, courseCode, activeAgeTier);
            const spirit = capturedSpiritForStage(entry.stage.key);
            const spiritOwned = spirit ? ownedSet.has(spirit.key) : false;

            return (
              <button
                key={entry.stage.key}
                type="button"
                onClick={() => setSelectedKey(entry.stage.key)}
                style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center text-center transition ${
                  entry.unlocked ? "cursor-pointer" : "opacity-65"
                }`}
              >
                {entry.isCurrent && (
                  <span className="mb-0.5 animate-bounce rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-[#2a1506] shadow">
                    {petDef.emoji} 当前
                  </span>
                )}
                <div
                  className={`relative grid h-12 w-12 place-items-center rounded-2xl border transition ${
                    isSelected
                      ? "scale-110 border-amber-300 bg-amber-400/30 shadow-[0_0_20px_rgba(251,191,36,0.5)]"
                      : entry.cleared
                        ? "border-emerald-300/60 bg-emerald-500/25"
                        : entry.unlocked
                          ? "border-sky-300/60 bg-indigo-900/80"
                          : "border-white/20 bg-slate-900/85"
                  }`}
                >
                  {entry.unlocked ? (
                    <span className="text-lg font-black text-amber-100">
                      {entry.stage.kind === "boss" ? "⚔️" : entry.stage.kind === "rebuttal" ? "⚖️" : idx + 1}
                    </span>
                  ) : (
                    <LockIcon className="h-4 w-4 text-white/55" />
                  )}
                  {spirit && (
                    <span
                      title={spirit.name}
                      className={`absolute -right-2 -top-2 grid h-5 w-5 place-items-center rounded-full text-[11px] ring-1 ${
                        spiritOwned
                          ? "bg-emerald-500 text-white ring-emerald-200"
                          : "bg-slate-950 text-amber-200 ring-amber-300/50"
                      }`}
                    >
                      {spiritOwned ? "✓" : spirit.emoji}
                    </span>
                  )}
                </div>

                <div className="mt-1 max-w-[92px] rounded-xl bg-slate-950/85 px-2 py-1 ring-1 ring-white/15">
                  <div className="truncate text-[10px] font-black text-white">
                    {entry.stage.title}
                  </div>
                  <div className="text-[10px] font-bold text-[#B86814]">
                    {brief.wordCount} 枚词印
                  </div>
                  {entry.cleared && (
                    <div className="text-[9px] text-amber-300">
                      {"★".repeat(entry.stars)}
                    </div>
                  )}
                </div>
              </button>
            );
          })}

          {/* 每日词灵试炼全词库入口 */}
          <button
            type="button"
            onClick={onStartDailyTrial}
            className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full border border-amber-300/50 bg-indigo-600/90 px-3 py-1.5 text-[11px] font-black text-white shadow-lg active:scale-95"
          >
            <span>✨ 每日词灵试炼</span>
          </button>

          {/* 错词复仇裂隙快捷节点 */}
          {weakWords.length > 0 && (
            <button
              type="button"
              onClick={onStartRevenge}
              className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full border border-rose-300/50 bg-rose-600/85 px-3 py-1.5 text-[11px] font-black text-white shadow-lg animate-pulse active:scale-95"
            >
              <span>🔥 回声试炼裂隙 ({weakWords.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* 底部：选定关卡详细学习情报卷轴（绘本暖卡，精简无胶囊汤） */}
      {selectedEntry && selectedBrief && (
        <div className="relative z-10 mx-auto w-full max-w-md px-3 pb-4 pb-safe">
          <div className={`p-4 ${tierTheme.battleCardClass}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#B86814]">
                  {selectedEntry.stage.chapterTag} · {selectedBrief.difficultyLabel}
                </div>
                <h3 className="font-game-display mt-0.5 truncate text-lg font-black text-[#2C221E]">
                  {selectedEntry.stage.title}
                </h3>
              </div>
              {selectedEntry.cleared && (
                <div className="flex shrink-0 items-center gap-0.5">
                  {[1, 2, 3].map((n) => (
                    <StarIcon
                      key={n}
                      filled={n <= selectedEntry.stars}
                      className="h-4 w-4"
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="mt-1.5 text-xs font-extrabold text-[#1E5B94]">
              {selectedBrief.wordCount} 枚星语词印 · {selectedBrief.modeSummary}
            </div>

            <div className="mt-2.5 space-y-1 border-t border-[#EFE3D0] pt-2.5 text-xs">
              <div className="font-bold text-[#2C221E]">
                <span className="text-[#1E7A48]">本关冒险：</span>
                {selectedBrief.learningGoal}
              </div>
              <div className="font-medium text-[#7A685E]">
                <span className="font-bold text-[#B85D0E]">星语秘诀：</span>
                {selectedBrief.grammarFocus}
              </div>
            </div>

            {selectedSpirit && (
              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#EFE3D0] pt-2.5">
                <div className="flex min-w-0 items-center gap-2">
                  {selectedSpirit.artImage ? (
                    <SafeArtImage
                      src={withBasePath(selectedSpirit.artImage)}
                      alt={selectedSpirit.name}
                      className="h-8 w-8 shrink-0 object-contain"
                      fallbackEmoji={selectedSpirit.emoji}
                      fallbackClassName="grid h-8 w-8 shrink-0 place-items-center text-xl"
                    />
                  ) : (
                    <span className="text-xl">{selectedSpirit.emoji}</span>
                  )}
                  <span className="truncate text-xs font-black text-[#2C221E]">
                    伙伴：{selectedSpirit.name}
                  </span>
                </div>
                <span
                  className={`shrink-0 text-xs font-extrabold ${
                    ownedSet.has(selectedSpirit.key) ? "text-[#1E7A48]" : "text-[#B86814]"
                  }`}
                >
                  {ownedSet.has(selectedSpirit.key) ? "✓ 已收编" : "通关解锁"}
                </span>
              </div>
            )}

            <div className="mt-3.5 flex gap-2.5">
              {selectedEntry.unlocked ? (
                <>
                  <button
                    type="button"
                    onClick={() => onEnterLocalMap(selectedEntry.stage)}
                    className="kid-btn-secondary flex-1 py-2.5 text-xs font-black"
                  >
                    进庭院探索
                  </button>
                  <button
                    type="button"
                    onClick={() => onDirectBattle(selectedEntry.stage)}
                    className="kid-btn-primary flex flex-1 items-center justify-center gap-1.5 py-2.5 text-xs font-black"
                  >
                    <SwordIcon className="h-4 w-4" />
                    <span>{selectedEntry.cleared ? "直接重战" : "直接迎战"}</span>
                  </button>
                </>
              ) : (
                <div className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-[#F3E9D8] py-2.5 text-xs font-bold text-[#8B766A]">
                  <LockIcon className="h-3.5 w-3.5" />
                  <span>通关上一关解锁此区域</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
