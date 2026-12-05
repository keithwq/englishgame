"use client";

import { useState } from "react";
import Link from "next/link";
import { withBasePath } from "@/lib/basePath";
import { PET_CATALOG, petSpeciesDef, type PetSpeciesKey } from "@/game/content/cosmetics";
import {
  adventureMetaFor,
  PLACEMENT_QUESTIONS,
  recommendCourseCode,
  type PlacementRecommendation,
} from "@/game/placement";
import type { StoryStage } from "@/game/phaserData";
import { pickCharacterLine, speakCharacterLine } from "@/lib/characterAudio";
import type { GameSettings } from "@/lib/gameSettings";
import { playSfx } from "@/lib/sfx";
import type { SwitchableCourse } from "@/components/camp/CourseSwitcherModal";

const AGE_MODES: { key: "auto" | "fairytale" | "campus" | "youth"; label: string; desc: string }[] = [
  { key: "auto", label: "智能匹配", desc: "按所选难度自动匹配" },
  { key: "fairytale", label: "启蒙童话", desc: "温暖纯真绘本风" },
  { key: "campus", label: "少年吐槽", desc: "幽默校园生活梗" },
  { key: "youth", label: "青春进阶", desc: "悬疑思辨成长风" },
];

export function SystemSettingsModal({
  open,
  onClose,
  settings,
  onChangeSettings,
  ageMode,
  onChangeAgeMode,
  onReturnToTitle,
}: {
  open: boolean;
  onClose: () => void;
  settings: GameSettings;
  onChangeSettings: (partial: Partial<GameSettings>) => void;
  ageMode: string;
  onChangeAgeMode: (mode: string) => Promise<void>;
  onReturnToTitle?: () => void;
}) {
  const [savingAge, setSavingAge] = useState(false);

  if (!open) return null;

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-pop max-h-[85dvh] w-full max-w-sm overflow-y-auto rounded-3xl border border-amber-300/35 bg-[#120e2c]/95 p-5 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-amber-300/20 pb-3">
          <div>
            <div className="text-[10px] font-bold tracking-widest text-amber-300/75">SYSTEM</div>
            <h2 className="text-lg font-black text-amber-100">⚙ 系统与体验设置</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white/80"
          >
            关闭
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {/* 游戏音效 */}
          <div className="flex items-center justify-between rounded-2xl bg-white/6 px-3.5 py-2.5 ring-1 ring-white/10">
            <div>
              <div className="text-sm font-black">游戏音效</div>
              <div className="text-[11px] text-white/60">施法、受击、金币与开篇钟鸣</div>
            </div>
            <button
              type="button"
              onClick={() => {
                const next = !settings.sfxEnabled;
                onChangeSettings({ sfxEnabled: next });
                if (next) playSfx("pop");
              }}
              className={`rounded-full px-3.5 py-1 text-xs font-black transition ${
                settings.sfxEnabled
                  ? "bg-amber-400 text-[#2a1506]"
                  : "bg-white/12 text-white/55"
              }`}
            >
              {settings.sfxEnabled ? "开启" : "关闭"}
            </button>
          </div>

          {/* 角色个性语音 */}
          <div className="flex items-center justify-between rounded-2xl bg-white/6 px-3.5 py-2.5 ring-1 ring-white/10">
            <div>
              <div className="text-sm font-black">角色个性语音</div>
              <div className="text-[11px] text-white/60">发招台词、受击反应与剧情配音</div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const line = pickCharacterLine("fox", "cast") || "看我的星光魔法！";
                  if (!settings.voiceEnabled) onChangeSettings({ voiceEnabled: true });
                  speakCharacterLine("fox", line);
                }}
                className="rounded-full bg-sky-400/20 px-2.5 py-1 text-[11px] font-bold text-sky-200"
              >
                试听
              </button>
              <button
                type="button"
                onClick={() => onChangeSettings({ voiceEnabled: !settings.voiceEnabled })}
                className={`rounded-full px-3 py-1 text-xs font-black transition ${
                  settings.voiceEnabled
                    ? "bg-amber-400 text-[#2a1506]"
                    : "bg-white/12 text-white/55"
                }`}
              >
                {settings.voiceEnabled ? "开启" : "关闭"}
              </button>
            </div>
          </div>

          {/* 动画与粒子特效 */}
          <div className="flex items-center justify-between rounded-2xl bg-white/6 px-3.5 py-2.5 ring-1 ring-white/10">
            <div>
              <div className="text-sm font-black">画面动画与粒子</div>
              <div className="text-[11px] text-white/60">镜头运镜、萤火虫与烟花特效</div>
            </div>
            <div className="flex gap-1 rounded-full bg-black/35 p-0.5">
              <button
                type="button"
                onClick={() => onChangeSettings({ animLevel: "full" })}
                className={`rounded-full px-2.5 py-1 text-[11px] font-black ${
                  settings.animLevel === "full"
                    ? "bg-amber-400 text-[#2a1506]"
                    : "text-white/60"
                }`}
              >
                华丽
              </button>
              <button
                type="button"
                onClick={() => onChangeSettings({ animLevel: "reduced" })}
                className={`rounded-full px-2.5 py-1 text-[11px] font-black ${
                  settings.animLevel === "reduced"
                    ? "bg-amber-400 text-[#2a1506]"
                    : "text-white/60"
                }`}
              >
                精简
              </button>
            </div>
          </div>

          {/* 剧情语气风格（分龄） */}
          <div className="rounded-2xl bg-white/6 p-3 ring-1 ring-white/10">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-black text-amber-200">剧情语气风格</span>
              {savingAge && <span className="text-[10px] text-amber-300">保存中…</span>}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {AGE_MODES.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  disabled={savingAge}
                  onClick={async () => {
                    playSfx("pop");
                    setSavingAge(true);
                    await onChangeAgeMode(m.key);
                    setSavingAge(false);
                  }}
                  className={`rounded-xl px-2.5 py-2 text-left transition ${
                    ageMode === m.key
                      ? "bg-amber-400/20 text-amber-100 ring-1 ring-amber-300"
                      : "bg-white/5 text-white/75"
                  }`}
                >
                  <div className="text-xs font-black">{m.label}</div>
                  <div className="truncate text-[10px] text-white/55">{m.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <Link
            href="/codex"
            className="flex items-center justify-between rounded-2xl bg-white/6 px-3.5 py-2.5 text-xs font-black text-amber-200 ring-1 ring-white/10 hover:bg-white/10"
          >
            <span>📖 典籍与怪物图鉴</span>
            <span className="text-white/60">查看收集 →</span>
          </Link>

          {onReturnToTitle && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onReturnToTitle();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-300/40 bg-amber-400/18 py-2.5 text-xs font-black text-amber-200 hover:bg-amber-400/28 active:scale-[0.98]"
            >
              <span>🏠 返回标题首页</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function TitleScreenOverlay({
  storyStage,
  petName,
  petLevel,
  petSpecies,
  unlockedSpecies,
  coins,
  isVip,
  courses,
  activeCourseId,
  activeCourseCode,
  settings,
  ageMode,
  onContinue,
  onStartNew,
  onCourseChanged,
  onPetChanged,
  onOpenWardrobe,
  onOpenSettings,
  onToggleAudio,
}: {
  storyStage: StoryStage;
  petName: string;
  petLevel: number;
  petSpecies: string;
  unlockedSpecies: string[];
  coins: number;
  isVip: boolean;
  courses: SwitchableCourse[];
  activeCourseId: string;
  activeCourseCode: string;
  settings: GameSettings;
  ageMode: string;
  onContinue: () => void;
  onStartNew: () => void;
  onCourseChanged: (courseId: string, courseCode: string, nextCoins?: number) => void;
  onPetChanged: (species: string, unlocked: string[], nextCoins: number) => void;
  onOpenWardrobe: () => void;
  onOpenSettings: () => void;
  onToggleAudio: () => void;
}) {
  const [modal, setModal] = useState<null | "difficulty" | "pet">(null);
  const [diffTab, setDiffTab] = useState<"courses" | "test">("courses");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");

  // 定级测试状态
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [placementRes, setPlacementRes] = useState<PlacementRecommendation | null>(null);

  const courseMeta = adventureMetaFor(activeCourseCode);
  const activePetDef = petSpeciesDef(petSpecies);
  const stageCaption =
    storyStage === "act1_intro"
      ? "第一章 第 1 幕 · 月夜花园寻书"
      : storyStage === "act2_ambush"
        ? "第一章 第 2 幕 · 击退唠叨怪"
        : "第一章 已通关 · 自由探索庭院";

  function notify(msg: string) {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(""), 2400);
  }

  async function selectCourse(course: SwitchableCourse) {
    if (course.id === activeCourseId) {
      notify(`当前已是「${adventureMetaFor(course.code).badge}」`);
      return;
    }
    setBusy(true);
    const endpoint = course.unlocked ? "/api/courses/switch" : "/api/courses/unlock";
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId: course.id }),
      });
      const json = await res.json();
      setBusy(false);
      if (!res.ok || !json.ok) {
        notify(json.error || "切换失败");
        return;
      }
      playSfx("coin");
      onCourseChanged(
        course.id,
        course.code,
        typeof json.data?.coins === "number" ? json.data.coins : undefined,
      );
      notify(`已切换为「${adventureMetaFor(course.code).badge}」`);
    } catch {
      setBusy(false);
      notify("网络异常，请重试");
    }
  }

  async function selectPet(species: PetSpeciesKey) {
    setBusy(true);
    try {
      const res = await fetch("/api/pet/select", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ species }),
      });
      const json = await res.json();
      setBusy(false);
      if (!res.ok || !json.ok) {
        notify(json.error || "切换语灵失败");
        return;
      }
      playSfx("foxHappy");
      onPetChanged(json.data.species, json.data.unlockedSpecies, json.data.coins);
      notify(`已出战「${petSpeciesDef(species).name}」`);
    } catch {
      setBusy(false);
      notify("网络异常，请重试");
    }
  }

  function handleAnswerPlacement(optIdx: number) {
    playSfx("pop");
    const nextAns = [...answers, optIdx];
    setAnswers(nextAns);
    if (qIdx + 1 < PLACEMENT_QUESTIONS.length) {
      setQIdx(qIdx + 1);
    } else {
      const rec = recommendCourseCode(nextAns);
      setPlacementRes(rec);
      playSfx("victory");
    }
  }

  async function applyPlacementRecommendation() {
    if (!placementRes) return;
    const match = courses.find((c) => c.code === placementRes.courseCode);
    if (!match) {
      notify(`建议选择「${placementRes.levelLabel}」`);
      return;
    }
    await selectCourse(match);
  }

  const unlockedSet = new Set(unlockedSpecies);
  const currentQ = PLACEMENT_QUESTIONS[qIdx];

  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-between bg-gradient-to-b from-[#070618]/80 via-[#0e0b24]/28 to-[#070618]/92 px-5 pt-4 pb-6 text-white select-none">
      {/* 顶部右侧：仅保留极简声音切换，绝不叠乱七八糟的状态栏 */}
      <div className="flex items-center justify-between pt-safe">
        <span className="rounded-full bg-slate-950/55 px-3 py-1 text-[11px] font-bold tracking-wider text-amber-200/85 ring-1 ring-amber-300/25 backdrop-blur-sm">
          {courseMeta.badge} · 🪙 {coins}
        </span>
        <button
          type="button"
          onClick={onToggleAudio}
          className="grid h-9 w-9 place-items-center rounded-full bg-slate-950/60 text-sm text-amber-200 ring-1 ring-amber-300/30 backdrop-blur-sm active:scale-95"
          title="静音 / 开启声音"
        >
          {settings.sfxEnabled || settings.voiceEnabled ? "🔊" : "🔇"}
        </button>
      </div>

      {/* 上部：光荣古典暗金标题徽标 */}
      <div className="mt-1 text-center">
        <div className="mx-auto flex max-w-[240px] items-center gap-2 text-[10px] font-bold tracking-[0.28em] text-amber-300/75">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-amber-300/60" />
          <span>LEXIPET CHRONICLES</span>
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-amber-300/60" />
        </div>
        <h1 className="mt-1.5 bg-gradient-to-b from-amber-100 via-amber-300 to-amber-500 bg-clip-text font-serif text-4xl font-black tracking-[0.22em] text-transparent drop-shadow-[0_4px_18px_rgba(251,191,36,0.35)]">
          语宠闯关
        </h1>
        <div className="mt-1.5 inline-block rounded-full border border-amber-300/30 bg-[#120e2e]/75 px-3.5 py-0.5 text-[11px] font-bold tracking-wider text-amber-100/90 backdrop-blur-sm">
          第一章 · 失窃的星语书页
        </div>
      </div>

      {/* 中部：当前出战语灵微光展示 */}
      <div className="my-auto flex flex-col items-center py-2">
        <div className="relative flex h-28 w-28 items-center justify-center">
          <div className="absolute inset-2 rounded-full bg-amber-400/20 blur-xl" />
          {petSpecies === "fox" ? (
            <img
              src={withBasePath("/game-art/pet-fox.png")}
              alt={petName}
              className="relative h-28 w-28 animate-float object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.65)]"
            />
          ) : (
            <div className="relative grid h-24 w-24 animate-float place-items-center rounded-full border border-amber-300/45 bg-gradient-to-b from-indigo-900/90 to-slate-950/90 text-5xl shadow-2xl">
              {activePetDef.emoji}
            </div>
          )}
        </div>
        <div className="mt-1 rounded-full bg-slate-950/65 px-3 py-0.5 text-xs font-bold text-amber-100 ring-1 ring-white/15">
          {petName} · {activePetDef.name} Lv.{petLevel}
        </div>
      </div>

      {/* 下部：经典光荣竖排金边选项卷轴菜单 */}
      <div className="mx-auto w-full max-w-xs overflow-hidden rounded-2xl border border-amber-300/45 bg-[#0e0b25]/88 shadow-[0_18px_50px_rgba(0,0,0,0.72)] backdrop-blur-md">
        <button
          type="button"
          onClick={onContinue}
          className="group flex w-full items-center justify-between border-b border-amber-300/20 bg-gradient-to-r from-amber-400/22 via-amber-500/10 to-transparent px-4 py-3 text-left transition hover:from-amber-400/32 active:scale-[0.99]"
        >
          <div>
            <div className="flex items-center gap-2 text-base font-black tracking-wider text-amber-200">
              <span className="text-amber-300">▶</span>
              <span>继续游戏</span>
            </div>
            <div className="mt-0.5 pl-5 text-[11px] text-amber-100/70">{stageCaption}</div>
          </div>
          <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-black text-[#2a1506]">
            出发
          </span>
        </button>

        <button
          type="button"
          onClick={onStartNew}
          className="flex w-full items-center justify-between border-b border-white/10 px-4 py-2.5 text-left transition hover:bg-white/6 active:scale-[0.99]"
        >
          <span className="flex items-center gap-2 text-sm font-black tracking-wider text-white/95">
            <span className="text-sky-300">✦</span>
            <span>开始游戏</span>
          </span>
          <span className="text-[11px] text-white/55">序章重开</span>
        </button>

        <button
          type="button"
          onClick={() => {
            playSfx("pop");
            setDiffTab("courses");
            setModal("difficulty");
          }}
          className="flex w-full items-center justify-between border-b border-white/10 px-4 py-2.5 text-left transition hover:bg-white/6 active:scale-[0.99]"
        >
          <span className="flex items-center gap-2 text-sm font-black tracking-wider text-white/95">
            <span className="text-emerald-300">🎯</span>
            <span>难度与水平测试</span>
          </span>
          <span className="text-[11px] font-bold text-amber-200/85">{courseMeta.badge} ▸</span>
        </button>

        <button
          type="button"
          onClick={() => {
            playSfx("pop");
            setModal("pet");
          }}
          className="flex w-full items-center justify-between border-b border-white/10 px-4 py-2.5 text-left transition hover:bg-white/6 active:scale-[0.99]"
        >
          <span className="flex items-center gap-2 text-sm font-black tracking-wider text-white/95">
            <span>{activePetDef.emoji}</span>
            <span>语灵与换装</span>
          </span>
          <span className="text-[11px] text-white/60">选宠 · 装扮 ▸</span>
        </button>

        <button
          type="button"
          onClick={() => {
            playSfx("pop");
            onOpenSettings();
          }}
          className="flex w-full items-center justify-between px-4 py-2.5 text-left transition hover:bg-white/6 active:scale-[0.99]"
        >
          <span className="flex items-center gap-2 text-sm font-black tracking-wider text-white/95">
            <span className="text-amber-200">⚙</span>
            <span>系统设置</span>
          </span>
          <span className="text-[11px] text-white/55">
            音效 · 语音 · 动画 · {AGE_MODES.find((a) => a.key === ageMode)?.label ?? "智能"}
          </span>
        </button>
      </div>

      {/* 页内弹窗 1：难度选择 & 6 题水平定级测试 */}
      {modal === "difficulty" && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setModal(null)}
        >
          <div
            className="animate-pop max-h-[84dvh] w-full max-w-sm overflow-y-auto rounded-3xl border border-amber-300/40 bg-[#120e2c]/96 p-5 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex gap-1.5 rounded-xl bg-white/10 p-1">
                <button
                  type="button"
                  onClick={() => setDiffTab("courses")}
                  className={`rounded-lg px-3 py-1 text-xs font-black ${
                    diffTab === "courses" ? "bg-amber-400 text-[#2a1506]" : "text-white/75"
                  }`}
                >
                  🎯 选难度
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDiffTab("test");
                    setQIdx(0);
                    setAnswers([]);
                    setPlacementRes(null);
                  }}
                  className={`rounded-lg px-3 py-1 text-xs font-black ${
                    diffTab === "test" ? "bg-amber-400 text-[#2a1506]" : "text-white/75"
                  }`}
                >
                  🧪 趣味定级
                </button>
              </div>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white/80"
              >
                关闭
              </button>
            </div>

            {feedback && (
              <div className="mt-2 rounded-xl bg-amber-400/20 px-3 py-1.5 text-center text-xs font-bold text-amber-200">
                {feedback}
              </div>
            )}

            {diffTab === "courses" ? (
              <div className="mt-3 space-y-2">
                {courses.map((c) => {
                  const m = adventureMetaFor(c.code);
                  const isCurrent = c.id === activeCourseId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      disabled={busy}
                      onClick={() => selectCourse(c)}
                      className={`flex w-full items-center justify-between rounded-2xl p-3 text-left ring-1 transition ${
                        isCurrent
                          ? "bg-amber-400/18 ring-amber-300"
                          : "bg-white/6 ring-white/12 hover:bg-white/10"
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-2 text-sm font-black">
                          <span>{m.badge}</span>
                          <span className="text-[10px] font-bold text-amber-200/80">
                            {m.recommendedFor}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-white/65">{m.tagline}</div>
                      </div>
                      <span
                        className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-black ${
                          isCurrent
                            ? "bg-amber-400 text-[#2a1506]"
                            : c.unlocked || isVip
                              ? "bg-emerald-500/25 text-emerald-200"
                              : "bg-amber-400/20 text-amber-200"
                        }`}
                      >
                        {isCurrent ? "当前" : c.unlocked || isVip ? "切换" : "🪙 300"}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : placementRes ? (
              <div className="mt-4 space-y-3 text-center">
                <div className="text-xs font-bold text-amber-300">
                  定级完成 · 得分 {placementRes.score}/{placementRes.total}
                </div>
                <div className="text-2xl font-black text-white">{placementRes.levelLabel}</div>
                <p className="text-xs leading-relaxed text-white/75">{placementRes.summary}</p>
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setQIdx(0);
                      setAnswers([]);
                      setPlacementRes(null);
                    }}
                    className="rounded-2xl bg-white/10 px-4 py-2.5 text-xs font-bold text-white/80"
                  >
                    重测一次
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={applyPlacementRecommendation}
                    className="game-btn-gold flex-1 py-2.5 text-xs font-black text-white"
                  >
                    应用推荐难度
                  </button>
                </div>
              </div>
            ) : currentQ ? (
              <div className="mt-3 space-y-3">
                <div className="flex items-center justify-between text-[11px] text-amber-200/80">
                  <span>第 {qIdx + 1}/{PLACEMENT_QUESTIONS.length} 题</span>
                  <span>{currentQ.hint}</span>
                </div>
                <p className="rounded-2xl bg-white/8 p-3 text-sm font-bold leading-relaxed text-white">
                  {currentQ.prompt}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {currentQ.options.map((opt, idx) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleAnswerPlacement(idx)}
                      className="rounded-2xl bg-white/10 px-3 py-2.5 text-xs font-black text-white ring-1 ring-white/15 transition hover:bg-amber-400/20 active:scale-95"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* 页内弹窗 2：选出战语灵 & 跳转实时衣橱 */}
      {modal === "pet" && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setModal(null)}
        >
          <div
            className="animate-pop max-h-[84dvh] w-full max-w-sm overflow-y-auto rounded-3xl border border-amber-300/40 bg-[#120e2c]/96 p-5 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h2 className="text-base font-black text-amber-100">🦊 选择出战语灵</h2>
                <p className="text-[11px] text-white/60">当前出战：{activePetDef.name}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setModal(null);
                    onOpenWardrobe();
                  }}
                  className="rounded-full bg-amber-400 px-3 py-1 text-xs font-black text-[#2a1506]"
                >
                  👕 换装/盲盒
                </button>
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-white/80"
                >
                  关闭
                </button>
              </div>
            </div>

            {feedback && (
              <div className="mt-2 rounded-xl bg-amber-400/20 px-3 py-1.5 text-center text-xs font-bold text-amber-200">
                {feedback}
              </div>
            )}

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {PET_CATALOG.map((p) => {
                const ownedPet = unlockedSet.has(p.key);
                const isActive = p.key === petSpecies;
                const canClick = ownedPet || (p.tier === "starter" ? coins >= p.unlockCoins : isVip);
                return (
                  <button
                    key={p.key}
                    type="button"
                    disabled={busy || !canClick}
                    onClick={() => selectPet(p.key)}
                    className={`flex flex-col items-start rounded-2xl bg-gradient-to-br p-3 text-left ring-1 transition ${p.accent} ${
                      isActive ? "ring-2 ring-amber-300" : ""
                    } disabled:opacity-55`}
                  >
                    <div className="flex w-full items-center justify-between">
                      {p.key === "fox" ? (
                        <img src={withBasePath("/game-art/pet-fox.png")} alt={p.name} className="h-11 w-11 object-contain" />
                      ) : (
                        <span className="text-3xl">{p.emoji}</span>
                      )}
                      <span className="rounded-full bg-black/35 px-2 py-0.5 text-[10px] font-black text-amber-200">
                        {isActive
                          ? "出战中"
                          : ownedPet
                            ? "切换"
                            : p.tier === "vip"
                              ? "VIP"
                              : `🪙 ${p.unlockCoins}`}
                      </span>
                    </div>
                    <div className="mt-1.5 text-xs font-black text-white">{p.name}</div>
                    <div className="text-[10px] text-white/70">{p.trait}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
