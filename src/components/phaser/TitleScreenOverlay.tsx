"use client";

import { useState } from "react";
import Link from "next/link";
import { withBasePath } from "@/lib/basePath";
import { DEFAULT_EQUIPPED_COSMETICS, PET_CATALOG, petSpeciesDef, type PetSpeciesKey } from "@/game/content/cosmetics";
import {
  adventureMetaFor,
  PLACEMENT_QUESTIONS,
  recommendCourseCode,
  type PlacementRecommendation,
} from "@/game/placement";
import { AGE_TIER_META, resolveAgeTier, type AgeModePref, type AgeTier } from "@/game/campaign";
import type { StoryStage } from "@/game/phaserData";
import { pickCharacterLine, speakDialogue } from "@/lib/characterAudio";
import { EYE_CARE_OPTIONS } from "@/lib/eyeCare";
import type { GameSettings, VoiceLanguage } from "@/lib/gameSettings";
import { playSfx } from "@/lib/sfx";
import type { SwitchableCourse } from "@/components/game/CourseSwitcherModal";
import PetAvatar from "@/components/game/PetAvatar";

const AGE_MODES: { key: AgeModePref; label: string; desc: string }[] = [
  { key: "auto", label: "智能匹配", desc: "按所选课程自动匹配剧情线与难度" },
  { key: "fairytale", label: "启蒙童话", desc: "温和节奏 + 萤火糖果桥与童话绘本" },
  { key: "campus", label: "初中校园", desc: "标准节奏 + 早八钟楼与宵禁监考" },
  { key: "youth", label: "高中推理", desc: "高阶节奏 + 现场勘查与控辩反驳" },
  { key: "global", label: "环球实战", desc: "雅思实战 + 国际机场与跨国峰会" },
];

export function SystemSettingsModal({
  open,
  onClose,
  settings,
  onChangeSettings,
  ageMode,
  activeAgeTier,
  onChangeAgeMode,
  onReturnToTitle,
}: {
  open: boolean;
  onClose: () => void;
  settings: GameSettings;
  onChangeSettings: (partial: Partial<GameSettings>) => void;
  ageMode: string;
  activeAgeTier?: AgeTier;
  onChangeAgeMode: (mode: string) => Promise<void>;
  onReturnToTitle?: () => void;
}) {
  const [savingAge, setSavingAge] = useState(false);

  if (!open) return null;

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/72 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="kid-card animate-pop max-h-[85dvh] w-full max-w-sm overflow-y-auto rounded-[28px] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#EFE3D0] pb-3">
          <h2 className="font-game-display text-xl font-black text-[#2C221E]">⚙ 设置</h2>
          <button
            type="button"
            aria-label="关闭"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-full bg-[#EFE4D2] text-sm font-black text-[#7A685E] hover:bg-[#E5D5BC]"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 divide-y divide-[#F0E5D4]">
          {/* 游戏音效 */}
          <div className="flex items-center justify-between py-3">
            <div>
              <div className="text-sm font-black text-[#2C221E]">游戏音效</div>
              <div className="text-xs font-medium text-[#7A685E]">施法、金币与提示音</div>
            </div>
            <button
              type="button"
              onClick={() => {
                const next = !settings.sfxEnabled;
                onChangeSettings({ sfxEnabled: next });
                if (next) playSfx("pop");
              }}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-black transition ${
                settings.sfxEnabled
                  ? "bg-[#FFB84D] text-white"
                  : "bg-[#EFE4D2] text-[#7A685E]"
              }`}
            >
              {settings.sfxEnabled ? "已开启" : "已关闭"}
            </button>
          </div>

          {/* 角色配音与语言切换 */}
          <div className="space-y-2.5 py-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-black text-[#2C221E]">角色语音</div>
                <div className="text-xs font-medium text-[#7A685E]">对话与英文朗读</div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const zhLine = pickCharacterLine("fox", "cast", "zh") || "看我的星光魔法！";
                    const enLine = pickCharacterLine("fox", "cast", "en") || "Watch my starlight magic!";
                    if (!settings.voiceEnabled) onChangeSettings({ voiceEnabled: true });
                    speakDialogue("fox", { zh: zhLine, en: enLine }, { langOverride: settings.voiceLang });
                  }}
                  className="rounded-xl bg-[#EAF4FF] px-3 py-1.5 text-xs font-extrabold text-[#1E5B94]"
                >
                  试听
                </button>
                <button
                  type="button"
                  onClick={() => onChangeSettings({ voiceEnabled: !settings.voiceEnabled })}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-black transition ${
                    settings.voiceEnabled
                      ? "bg-[#FFB84D] text-white"
                      : "bg-[#EFE4D2] text-[#7A685E]"
                  }`}
                >
                  {settings.voiceEnabled ? "已开启" : "已关闭"}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#7A685E]">配音语言</span>
              <div className="flex gap-1 rounded-xl bg-[#F3E9D8] p-1">
                {(
                  [
                    { key: "zh", label: "中文" },
                    { key: "en", label: "英文" },
                    { key: "bilingual", label: "双语" },
                  ] as { key: VoiceLanguage; label: string }[]
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      playSfx("pop");
                      onChangeSettings({ voiceLang: item.key, voiceEnabled: true });
                      speakDialogue(
                        "fox",
                        { zh: "看我的星光魔法！", en: "Watch my starlight magic!" },
                        { langOverride: item.key },
                      );
                    }}
                    className={`rounded-lg px-2.5 py-1 text-xs font-black transition ${
                      settings.voiceLang === item.key
                        ? "bg-[#FFB84D] text-white"
                        : "text-[#7A685E]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 隐藏中文线索（防跳过英文语境） */}
          <div className="flex items-center justify-between gap-2 py-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-sm font-black text-[#2C221E]">
                <span>隐藏中文线索</span>
                {(activeAgeTier === "youth" || activeAgeTier === "global") && (
                  <span className="rounded-full bg-[#EAF4FF] px-2 py-0.5 text-[10px] font-extrabold text-[#1E5B94]">
                    高龄推荐
                  </span>
                )}
              </div>
              <div className="text-xs font-medium text-[#7A685E]">
                专注英文语境，答题卡支持单题临时偷看
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.hideChineseClue}
              data-setting-toggle="hide-chinese-clue"
              onClick={() => {
                playSfx("pop");
                onChangeSettings({ hideChineseClue: !settings.hideChineseClue });
              }}
              className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-black transition ${
                settings.hideChineseClue
                  ? "bg-[#1E5B94] text-white"
                  : "bg-[#EFE4D2] text-[#7A685E]"
              }`}
            >
              {settings.hideChineseClue ? "纯英挑战" : "显示线索"}
            </button>
          </div>

          {/* 家长每日护眼提醒 */}
          <div className="py-3">
            <div className="mb-2 flex items-center justify-between">
              <div>
                <div className="text-sm font-black text-[#2C221E]">👀 每日护眼提醒</div>
                <div className="text-xs font-medium text-[#7A685E]">
                  累计达标后仅在关卡结算时温和提醒休息
                </div>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#F3E9D8] p-1">
              {EYE_CARE_OPTIONS.map((opt) => (
                <button
                  key={opt.minutes}
                  type="button"
                  data-eyecare-option={String(opt.minutes)}
                  onClick={() => {
                    playSfx("pop");
                    onChangeSettings({ eyeCareMinutes: opt.minutes });
                  }}
                  className={`rounded-lg py-1.5 text-xs font-black transition ${
                    settings.eyeCareMinutes === opt.minutes
                      ? "bg-[#2BB673] text-white"
                      : "text-[#7A685E]"
                  }`}
                >
                  {opt.shortLabel}
                </button>
              ))}
            </div>
          </div>

          {/* 动画与粒子特效 */}
          <div className="flex items-center justify-between py-3">
            <div>
              <div className="text-sm font-black text-[#2C221E]">画面动效</div>
              <div className="text-xs font-medium text-[#7A685E]">粒子与运镜特效</div>
            </div>
            <div className="flex gap-1 rounded-xl bg-[#F3E9D8] p-1">
              <button
                type="button"
                onClick={() => onChangeSettings({ animLevel: "full" })}
                className={`rounded-lg px-3 py-1 text-xs font-black ${
                  settings.animLevel === "full"
                    ? "bg-[#FFB84D] text-white"
                    : "text-[#7A685E]"
                }`}
              >
                华丽
              </button>
              <button
                type="button"
                onClick={() => onChangeSettings({ animLevel: "reduced" })}
                className={`rounded-lg px-3 py-1 text-xs font-black ${
                  settings.animLevel === "reduced"
                    ? "bg-[#FFB84D] text-white"
                    : "text-[#7A685E]"
                }`}
              >
                柔和
              </button>
            </div>
          </div>

          {/* 剧情语气风格（分龄） */}
          <div className="py-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-black text-[#7A685E]">冒险风格</span>
              {savingAge && <span className="text-xs font-bold text-[#C46A10]">保存中…</span>}
            </div>
            <div className="grid grid-cols-2 gap-2">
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
                  className={`rounded-2xl border px-3 py-2 text-left transition ${
                    ageMode === m.key
                      ? "border-[#F3B352] bg-[#FFF2D6] text-[#2C221E]"
                      : "border-[#E9DAC2] bg-white text-[#5B493F] hover:bg-[#FAF3E8]"
                  }`}
                >
                  <div className="text-xs font-black">{m.label}</div>
                  <div className="truncate text-[11px] font-medium text-[#8B766A]">{m.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-3 space-y-2 border-t border-[#EFE3D0] pt-3">
          <Link
            href="/collection"
            className="kid-btn-secondary flex w-full items-center justify-between px-4 py-2.5 text-xs font-black"
          >
            <span>📖 典籍与怪物图鉴</span>
            <span>查看 →</span>
          </Link>

          {onReturnToTitle && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onReturnToTitle();
              }}
              className="kid-btn-primary w-full py-2.5 text-xs font-black"
            >
              🏠 返回标题首页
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
  const activeTier = resolveAgeTier(activeCourseCode, ageMode);
  const tierMeta = AGE_TIER_META[activeTier];
  const stageCaption =
    storyStage === "act1_intro"
      ? `${tierMeta.chapterCode} · ${tierMeta.chapterSubtitle}`
      : storyStage === "act2_ambush"
        ? `${tierMeta.name} · 冲刺终战对决`
        : `${tierMeta.name} · 本线已通关`;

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
        <h1 className="font-game-display mt-1.5 bg-gradient-to-b from-amber-100 via-amber-300 to-amber-500 bg-clip-text text-4xl font-black tracking-[0.16em] text-transparent drop-shadow-[0_4px_18px_rgba(251,191,36,0.35)]">
          语宠闯关
        </h1>
        <div className="mt-1.5 inline-block rounded-full border border-amber-300/30 bg-[#120e2e]/75 px-3.5 py-0.5 text-[11px] font-bold tracking-wider text-amber-100/90 backdrop-blur-sm">
          {tierMeta.chapterTitle}
        </div>
      </div>

      {/* 中部：当前出战语灵微光展示 */}
      <div className="my-auto flex flex-col items-center py-2">
        <div className="relative flex h-28 w-28 items-center justify-center">
          <div className="absolute inset-2 rounded-full bg-amber-400/20 blur-xl" />
          <PetAvatar
            species={petSpecies}
            className="relative h-28 w-28 animate-float drop-shadow-[0_10px_20px_rgba(0,0,0,0.65)]"
          />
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
          <span className="text-[11px] text-white/55">前情提要 · 选语灵</span>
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
            <span>冒险难度</span>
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

      {/* 页内弹窗 1：冒险难度选择 */}
      {modal === "difficulty" && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/72 p-4 backdrop-blur-sm"
          onClick={() => setModal(null)}
        >
          <div
            className="kid-card animate-pop max-h-[84dvh] w-full max-w-sm overflow-y-auto rounded-[28px] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex gap-1.5 rounded-xl bg-[#F3E9D8] p-1">
                <button
                  type="button"
                  onClick={() => setDiffTab("courses")}
                  className={`rounded-lg px-3 py-1 text-xs font-black transition ${
                    diffTab === "courses" ? "bg-[#FFB84D] text-white" : "text-[#7A685E]"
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
                  className={`rounded-lg px-3 py-1 text-xs font-black transition ${
                    diffTab === "test" ? "bg-[#FFB84D] text-white" : "text-[#7A685E]"
                  }`}
                >
                  ✨ 帮我挑难度
                </button>
              </div>
              <button
                type="button"
                aria-label="关闭"
                onClick={() => setModal(null)}
                className="grid h-8 w-8 place-items-center rounded-full bg-[#EFE4D2] text-sm font-black text-[#7A685E]"
              >
                ✕
              </button>
            </div>

            {feedback && (
              <div className="mt-2 rounded-xl bg-[#FFF2D6] px-3 py-1.5 text-center text-xs font-bold text-[#B85D0E]">
                {feedback}
              </div>
            )}

            {diffTab === "courses" ? (
              <div className="mt-3 space-y-2">
                {!isVip && (
                  <Link
                    href="/pricing"
                    onClick={() => setModal(null)}
                    className="flex items-center justify-between rounded-2xl border border-[#F3B352] bg-[#FFF6E5] px-3 py-2 text-[11px] font-black text-[#9A5B13]"
                  >
                    <span>👑 凭邀请码免费领 VIP，畅学全课程</span>
                    <span>激活 →</span>
                  </Link>
                )}
                <div className="max-h-[55vh] space-y-2 overflow-y-auto pr-0.5">
                {courses.map((c) => {
                  const m = adventureMetaFor(c.code);
                  const isCurrent = c.id === activeCourseId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      disabled={busy}
                      onClick={() => selectCourse(c)}
                      className={`flex w-full items-center justify-between rounded-2xl border-2 p-3 text-left transition ${
                        isCurrent
                          ? "border-[#F3B352] bg-[#FFF6E5]"
                          : "border-[#EADAC0] bg-white hover:bg-[#FAF3E8]"
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-2 text-sm font-black text-[#2C221E]">
                          <span>{m.badge}</span>
                          <span className="text-[11px] font-bold text-[#B86814]">
                            {m.recommendedFor}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] font-medium text-[#7A685E]">{m.tagline}</div>
                      </div>
                      <span
                        className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-black ${
                          isCurrent
                            ? "bg-[#FFB84D] text-white"
                            : c.unlocked || isVip
                              ? "bg-[#EAF6EE] text-[#1E7A48]"
                              : "bg-[#FFF2D6] text-[#B86814]"
                        }`}
                      >
                        {isCurrent ? "当前" : c.unlocked || isVip ? "切换" : "🪙 300"}
                      </span>
                    </button>
                  );
                })}
                </div>
              </div>
            ) : placementRes ? (
              <div className="mt-4 space-y-3 text-center">
                <div className="text-xs font-extrabold text-[#B86814]">
                  为你挑好啦！
                </div>
                <div className="font-game-display text-2xl font-black text-[#2C221E]">
                  {placementRes.levelLabel}
                </div>
                <p className="text-xs font-medium leading-relaxed text-[#7A685E]">
                  {placementRes.summary}
                </p>
                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setQIdx(0);
                      setAnswers([]);
                      setPlacementRes(null);
                    }}
                    className="kid-btn-secondary px-4 py-2.5 text-xs font-bold"
                  >
                    再挑一次
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={applyPlacementRecommendation}
                    className="kid-btn-primary flex-1 py-2.5 text-xs font-black"
                  >
                    就选这个难度
                  </button>
                </div>
              </div>
            ) : currentQ ? (
              <div className="mt-3 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-[#8B766A]">
                  <span>第 {qIdx + 1}/{PLACEMENT_QUESTIONS.length} 问</span>
                  <span>{currentQ.hint}</span>
                </div>
                <p className="rounded-2xl bg-[#F7EFE2] p-3.5 text-sm font-black leading-relaxed text-[#2C221E]">
                  {currentQ.prompt}
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {currentQ.options.map((opt, idx) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleAnswerPlacement(idx)}
                      className="kid-option-btn px-3 py-2.5 text-xs font-black"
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

      {/* 页内弹窗 2：选出战语灵 & 跳转实时衣橱（统一走 PetAvatar，杜绝 Emoji 混搭） */}
      {modal === "pet" && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/72 p-4 backdrop-blur-sm"
          onClick={() => setModal(null)}
        >
          <div
            className="kid-card animate-pop max-h-[84dvh] w-full max-w-sm overflow-y-auto rounded-[28px] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EFE3D0] pb-3">
              <div>
                <h2 className="font-game-display text-lg font-black text-[#2C221E]">选择出战语灵</h2>
                <p className="text-xs font-bold text-[#7A685E]">当前：{activePetDef.name}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setModal(null);
                    onOpenWardrobe();
                  }}
                  className="kid-btn-primary px-3 py-1.5 text-xs font-black"
                >
                  🎁 换装/盲盒
                </button>
                <button
                  type="button"
                  aria-label="关闭"
                  onClick={() => setModal(null)}
                  className="grid h-8 w-8 place-items-center rounded-full bg-[#EFE4D2] text-sm font-black text-[#7A685E]"
                >
                  ✕
                </button>
              </div>
            </div>

            {feedback && (
              <div className="mt-2 rounded-xl bg-[#FFF2D6] px-3 py-1.5 text-center text-xs font-bold text-[#B85D0E]">
                {feedback}
              </div>
            )}

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {PET_CATALOG.map((p) => {
                const ownedPet = unlockedSet.has(p.key);
                const isActive = p.key === petSpecies;
                const canClick =
                  ownedPet ||
                  (p.tier === "starter" ? coins >= p.unlockCoins : p.tier === "vip" ? isVip : false);
                return (
                  <button
                    key={p.key}
                    type="button"
                    disabled={busy || !canClick}
                    onClick={() => selectPet(p.key)}
                    className={`flex flex-col items-start rounded-2xl border-2 p-3 text-left transition ${
                      isActive
                        ? "border-[#F3B352] bg-[#FFF6E5]"
                        : "border-[#EADAC0] bg-white hover:bg-[#FAF3E8]"
                    } disabled:opacity-55`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <div className="h-12 w-12 shrink-0">
                        <PetAvatar species={p.key} cosmetics={DEFAULT_EQUIPPED_COSMETICS} />
                      </div>
                      <span
                        className={`rounded-xl px-2 py-0.5 text-[10px] font-black ${
                          isActive
                            ? "bg-[#FFB84D] text-white"
                            : ownedPet
                              ? "bg-[#EAF6EE] text-[#1E7A48]"
                              : "bg-[#F3E9D8] text-[#7A685E]"
                        }`}
                      >
                        {isActive
                          ? "出战中"
                          : ownedPet
                            ? "切换"
                            : p.tier === "captured"
                              ? "🔒 收编"
                              : p.tier === "vip"
                                ? "VIP"
                                : `🪙 ${p.unlockCoins}`}
                      </span>
                    </div>
                    <div className="mt-1.5 text-xs font-black text-[#2C221E]">{p.name}</div>
                    <div className="text-[11px] font-bold text-[#7A685E]">{p.trait}</div>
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
